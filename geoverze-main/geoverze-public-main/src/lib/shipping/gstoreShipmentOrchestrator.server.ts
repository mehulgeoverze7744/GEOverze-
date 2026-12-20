/**
 * Idempotent Gstore shipment orchestration (server-only).
 * Never mutates payment_status or marks orders shipped/delivered without a shipment record.
 */

import { createClient } from "@supabase/supabase-js";

import { GSTORE_PRODUCT_PRICES } from "../../features/store/lib/gstoreProductPrices.ts";

import {
  existingShipmentBlocksEligibility,
  findReusableShipmentRow,
} from "./gstoreShipmentLivePipelinePlan.ts";
import {
  fulfillmentSlugsToLoad,
  indexFulfillmentRowsForOrderLines,
} from "./gstoreFulfillmentSlug.ts";
import {
  evaluateShipmentEligibility,
  type FulfillmentRow,
  slugsMissingHsn,
} from "./shipmentEligibility.ts";
import {
  shiprocketLiveWritesForContext,
  type ShiprocketLiveWriteContext,
} from "./shiprocketLivePolicy.server.ts";

function serviceClient(): SupabaseClient | null {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export type ShipmentOrchestrationResult =
  | { outcome: "created"; shipmentId: string; liveApi: boolean }
  | { outcome: "eligible_pending"; shipmentId: string }
  | { outcome: "ineligible"; code: string; detail?: string }
  | { outcome: "error"; message: string };

function physicalBySlugMap(): Map<string, boolean> {
  const map = new Map<string, boolean>();
  for (const [slug, row] of Object.entries(GSTORE_PRODUCT_PRICES)) {
    map.set(slug, row.physical);
  }
  return map;
}

type ShipmentRow = {
  id: string;
  shipment_status: string;
  provider_shipment_id: string | null;
  provider_order_id: string | null;
  awb: string | null;
};

export async function createGstoreShipmentIfEligible(
  orderId: string,
  context: ShiprocketLiveWriteContext = "post_payment",
): Promise<ShipmentOrchestrationResult> {
  const client = serviceClient();
  if (!client) return { outcome: "error", message: "Supabase service client unavailable" };

  const { data: order, error: orderErr } = await client
    .from("gstore_orders")
    .select(
      `
      id, order_number, payment_status, order_status,
      customer_name, customer_email, customer_phone,
      shipping_name, shipping_line1, shipping_line2,
      shipping_city, shipping_state, shipping_pincode, shipping_country,
      subtotal_minor,
      gstore_order_items ( product_slug, product_name, sku, quantity, unit_price_minor )
    `,
    )
    .eq("id", orderId)
    .maybeSingle();

  if (orderErr || !order) return { outcome: "error", message: "Order not found" };

  const { data: existingShipments } = await client
    .from("gstore_shipments")
    .select("id, shipment_status, provider_shipment_id, provider_order_id, awb")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });

  const shipmentRows = (existingShipments ?? []) as ShipmentRow[];
  const hasBlockingShipment = shipmentRows.some((s) =>
    existingShipmentBlocksEligibility({
      shipment_status: String(s.shipment_status),
      provider_shipment_id: s.provider_shipment_id,
      provider_order_id: s.provider_order_id,
      awb: s.awb,
    }),
  );

  const orderItems = (order.gstore_order_items ?? []) as Array<{
    product_slug: string;
    product_name: string;
    sku: string;
    quantity: number;
    unit_price_minor: number;
  }>;
  const slugs = orderItems.map((i) => i.product_slug);
  const loadSlugs = fulfillmentSlugsToLoad(slugs);
  const { data: fulfillmentRows } = await client
    .from("gstore_product_fulfillment")
    .select(
      "product_slug, requires_shipping, logistics_ready, weight_g, length_cm, breadth_cm, height_cm, hsn_code",
    )
    .in("product_slug", loadSlugs.length ? loadSlugs : ["__none__"]);

  const fulfillmentBySlug = indexFulfillmentRowsForOrderLines(
    (fulfillmentRows ?? []) as FulfillmentRow[],
    slugs,
  );

  const missingHsn = slugsMissingHsn(
    orderItems.map((i) => ({ product_slug: i.product_slug, quantity: i.quantity })),
    fulfillmentBySlug,
  );
  if (missingHsn.length) {
    console.info("[gstore-shipment-orchestrator]", orderId, "missing_hsn", missingHsn.join(","));
  }

  const eligibility = evaluateShipmentEligibility({
    order: order,
    lines: orderItems.map((i) => ({
      product_slug: i.product_slug,
      quantity: i.quantity,
    })),
    physicalBySlug: physicalBySlugMap(),
    fulfillmentBySlug,
    hasActiveShipment: hasBlockingShipment,
  });

  if (!eligibility.eligible) {
    return {
      outcome: "ineligible",
      code: eligibility.code,
      detail: eligibility.detail,
    };
  }

  const reusable = findReusableShipmentRow(
    shipmentRows.map((s) => ({
      id: s.id,
      shipment_status: String(s.shipment_status),
      provider_shipment_id: s.provider_shipment_id,
      provider_order_id: s.provider_order_id,
      awb: s.awb,
    })),
  );

  let shipmentId: string;
  if (reusable) {
    shipmentId = reusable.id;
  } else {
    const { data: inserted, error: insertErr } = await client
      .from("gstore_shipments")
      .insert({
        order_id: orderId,
        provider: "shiprocket",
        shipment_status: "pending",
      })
      .select("id")
      .single();

    if (insertErr) {
      if (insertErr.code === "23505") {
        return { outcome: "ineligible", code: "active_shipment_exists" };
      }
      return { outcome: "error", message: insertErr.message };
    }
    shipmentId = inserted.id as string;
  }

  if (!shiprocketLiveWritesForContext(orderId, context)) {
    return { outcome: "eligible_pending", shipmentId };
  }

  return { outcome: "created", shipmentId, liveApi: true };
}

/** @deprecated Prefer `scheduleGstoreShipmentAfterPaidOrder` from gstorePaymentShipmentSchedule.server.ts */
export function scheduleGstoreShipmentCreation(orderId: string): void {
  void createGstoreShipmentIfEligible(orderId).catch((error) => {
    console.error(
      "[gstore-shipment-schedule]",
      orderId,
      error instanceof Error ? error.message : error,
    );
  });
}
