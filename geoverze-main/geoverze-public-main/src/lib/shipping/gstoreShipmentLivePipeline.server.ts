/**
 * Resume-safe Shiprocket fulfilment steps after a gstore_shipments row exists.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { scheduleShipmentLifecycleNotification } from "../notifications/shipmentCommerceNotifications.server.ts";

import { aggregatePackageFromOrderLines } from "./gstorePackageAggregate.ts";
import {
  fulfillmentSlugsToLoad,
  indexFulfillmentRowsForOrderLines,
} from "./gstoreFulfillmentSlug.ts";
import {
  activeShipmentBlocksNewRow,
  planLivePipelineSteps,
  shipmentRowNeedsCarrierOrderCreate,
  type ShipmentCarrierSnapshot,
} from "./gstoreShipmentLivePipelinePlan.ts";
import type { FulfillmentRow } from "./shipmentEligibility.ts";
import { slugsMissingHsn } from "./shipmentEligibility.ts";
import { parseShiprocketGenerateLabelResponse } from "./shiprocketLabelParse.server.ts";
import {
  shiprocketLiveWritesForContext,
  type ShiprocketLiveWriteContext,
} from "./shiprocketLivePolicy.server.ts";
import { buildGstoreShipmentRowPatchFromAwbAssignment } from "./shiprocketAwbAssignParse.server.ts";
import {
  assignAwb,
  checkServiceability,
  createAdhocOrder,
  generateShipmentLabel,
  schedulePickup,
  type CreateShipmentOrderInput,
} from "./shiprocketClient.server.ts";

export type LivePipelineResult = {
  ok: boolean;
  code: string;
  message?: string;
  stepsRun?: string[];
  shipment?: Record<string, unknown> | null;
};

function serviceClient(): SupabaseClient | null {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function toCarrierSnapshot(row: Record<string, unknown>): ShipmentCarrierSnapshot {
  return {
    shipment_status: String(row["shipment_status"] ?? "pending"),
    provider_shipment_id: row["provider_shipment_id"] != null ? String(row["provider_shipment_id"]) : null,
    provider_order_id: row["provider_order_id"] != null ? String(row["provider_order_id"]) : null,
    awb: row["awb"] != null ? String(row["awb"]) : null,
  };
}

async function latestShipment(client: SupabaseClient, orderId: string) {
  const { data } = await client
    .from("gstore_shipments")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data as Record<string, unknown> | null;
}

async function loadOrderBundle(client: SupabaseClient, orderId: string) {
  const { data: order } = await client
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
  if (!order) return null;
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
  return { order, orderItems, fulfillmentBySlug };
}

function buildCreateOrderInput(
  orderId: string,
  order: Record<string, unknown>,
  orderItems: Array<{
    product_slug: string;
    product_name: string;
    sku: string;
    quantity: number;
    unit_price_minor: number;
  }>,
  fulfillmentBySlug: Map<string, FulfillmentRow>,
): CreateShipmentOrderInput {
  const dims = aggregatePackageFromOrderLines(
    orderItems.map((i) => ({ product_slug: i.product_slug, quantity: i.quantity })),
    fulfillmentBySlug,
  );
  const lines = orderItems.map((i) => {
    const hsn = fulfillmentBySlug.get(i.product_slug)?.hsn_code?.trim();
    return {
      name: i.product_name,
      sku: i.sku || "gvrze-item",
      units: i.quantity,
      selling_price: Math.round(Number(i.unit_price_minor) / 100),
      ...(hsn ? { hsn } : {}),
    };
  });
  return {
    gstoreOrderId: orderId,
    orderNumber: String(order["order_number"]),
    customerName: String(order["customer_name"]),
    customerEmail: String(order["customer_email"]),
    customerPhone: String(order["customer_phone"] || order["shipping_name"]),
    shippingAddress: {
      line1: String(order["shipping_line1"]),
      line2: String(order["shipping_line2"] ?? ""),
      city: String(order["shipping_city"]),
      state: String(order["shipping_state"]),
      pincode: String(order["shipping_pincode"]),
      country: String(order["shipping_country"] || "India"),
    },
    lines,
    subtotalRupee: Math.round(Number(order["subtotal_minor"]) / 100),
    lengthCm: dims.lengthCm,
    breadthCm: dims.breadthCm,
    heightCm: dims.heightCm,
    weightKg: Math.max(dims.weightG / 1000, 0.1),
  };
}

export async function continueGstoreShipmentLivePipeline(
  orderId: string,
  context: ShiprocketLiveWriteContext,
): Promise<LivePipelineResult> {
  if (!shiprocketLiveWritesForContext(orderId, context)) {
    return { ok: true, code: "live_writes_skipped", stepsRun: [] };
  }

  const client = serviceClient();
  if (!client) return { ok: false, code: "server_config", message: "Service client unavailable" };

  const shipment = await latestShipment(client, orderId);
  if (!shipment?.id) return { ok: false, code: "shipment_not_found" };

  const snapshot = toCarrierSnapshot(shipment);
  const steps = planLivePipelineSteps(snapshot);
  if (!steps.length) return { ok: true, code: "nothing_to_do", shipment };

  const stepsRun: string[] = [];
  const bundle = await loadOrderBundle(client, orderId);
  if (!bundle) return { ok: false, code: "order_not_found" };

  const { order, orderItems, fulfillmentBySlug } = bundle;
  const shipmentId = String(shipment.id);
  let working = { ...shipment };

  for (const step of steps) {
    const snap = toCarrierSnapshot(working);
    if (step === "create_order" && !shipmentRowNeedsCarrierOrderCreate(snap)) continue;
    if (step === "serviceability") {
      const pickupPincode = process.env["SHIPROCKET_PICKUP_PINCODE"]?.trim() || "110001";
      const weightKg = buildCreateOrderInput(orderId, order, orderItems, fulfillmentBySlug).weightKg;
      const svc = await checkServiceability({
        pickupPincode,
        deliveryPincode: String(order["shipping_pincode"]),
        weightKg,
        cod: false,
      });
      if (!svc.ok) {
        await client
          .from("gstore_shipments")
          .update({ last_error: svc.error.message, shipment_status: "failed" })
          .eq("id", shipmentId);
        return { ok: false, code: "serviceability_failed", message: svc.error.message, stepsRun };
      }
      stepsRun.push(step);
      continue;
    }

    if (step === "create_order") {
      const missingHsn = slugsMissingHsn(
        orderItems.map((i) => ({ product_slug: i.product_slug, quantity: i.quantity })),
        fulfillmentBySlug,
      );
      if (missingHsn.length) {
        console.info("[gstore-shipment-live]", orderId, "missing_hsn", missingHsn.join(","));
      }

      const created = await createAdhocOrder(
        buildCreateOrderInput(orderId, order, orderItems, fulfillmentBySlug),
      );
      if (!created.ok) {
        await client
          .from("gstore_shipments")
          .update({
            shipment_status: "failed",
            last_error: created.error.message,
            retry_count: Number(working["retry_count"] ?? 0) + 1,
            raw_last_payload: created.error,
          })
          .eq("id", shipmentId);
        return { ok: false, code: "create_order_failed", message: created.error.message, stepsRun };
      }
      const raw = created.raw;
      const { data: updated } = await client
        .from("gstore_shipments")
        .update({
          shipment_status: "created",
          provider_order_id: created.ids.shiprocketOrderId,
          provider_shipment_id: created.ids.shiprocketShipmentId,
          raw_last_payload: raw,
          last_error: null,
        })
        .eq("id", shipmentId)
        .select("*")
        .single();
      working = (updated ?? working) as Record<string, unknown>;
      stepsRun.push(step);
      continue;
    }

    if (step === "assign_awb") {
      const existingAwb = working["awb"] != null ? String(working["awb"]).trim() : "";
      if (existingAwb) {
        stepsRun.push("assign_awb_skipped_existing");
        continue;
      }
      const providerId = working["provider_shipment_id"];
      if (!providerId) {
        return { ok: false, code: "missing_provider_shipment_id", stepsRun };
      }
      const assigned = await assignAwb(String(providerId));
      if (!assigned.ok) {
        const keepCreatedForRetry =
          assigned.error.code === "awb_processing" || assigned.error.code === "http_error";
        await client
          .from("gstore_shipments")
          .update({
            last_error: assigned.error.message,
            shipment_status: keepCreatedForRetry ? "created" : "failed",
            retry_count: Number(working["retry_count"] ?? 0) + 1,
            raw_last_payload: assigned.error,
          })
          .eq("id", shipmentId);
        const code =
          assigned.error.code === "awb_processing" ? "awb_processing" : "awb_failed";
        return { ok: false, code, message: assigned.error.message, stepsRun };
      }
      const rowPatch = buildGstoreShipmentRowPatchFromAwbAssignment(
        assigned.assignment,
        assigned.raw,
      );
      const { data: updated, error: awbUpdateErr } = await client
        .from("gstore_shipments")
        .update(rowPatch)
        .eq("id", shipmentId)
        .select("*")
        .single();
      if (awbUpdateErr) {
        console.error("[gstore-shipment-live]", orderId, "awb_persist_failed", awbUpdateErr.message);
        await client
          .from("gstore_shipments")
          .update({
            last_error: `awb_assigned_persist_failed: ${awbUpdateErr.message}`,
            shipment_status: "created",
            retry_count: Number(working["retry_count"] ?? 0) + 1,
          })
          .eq("id", shipmentId);
        return {
          ok: false,
          code: "awb_persist_failed",
          message: awbUpdateErr.message,
          stepsRun,
        };
      }
      working = (updated ?? working) as Record<string, unknown>;
      scheduleShipmentLifecycleNotification(shipmentId, "awb_assigned");
      stepsRun.push(step);
      continue;
    }

    if (step === "generate_label") {
      if (!working["awb"]) continue;
      const providerId = working["provider_shipment_id"];
      if (!providerId) continue;
      const label = await generateShipmentLabel(String(providerId));
      if (label.ok) {
        const parsed = parseShiprocketGenerateLabelResponse(label.raw);
        const prevRaw = (working["raw_last_payload"] as Record<string, unknown> | null) ?? {};
        const mergedRaw = {
          ...prevRaw,
          gvrze_label_url: parsed.labelUrl,
          label_response: label.raw,
        };
        await client
          .from("gstore_shipments")
          .update({
            raw_last_payload: mergedRaw,
            ...(parsed.outcome === "failed"
              ? { last_error: `label: ${parsed.message}` }
              : {}),
          })
          .eq("id", shipmentId);
        working = {
          ...working,
          raw_last_payload: mergedRaw,
        };
      }
      stepsRun.push(step);
      continue;
    }

    if (step === "schedule_pickup") {
      if (!working["awb"]) return { ok: false, code: "missing_awb", stepsRun };
      const providerId = working["provider_shipment_id"];
      if (!providerId) return { ok: false, code: "missing_provider_shipment_id", stepsRun };
      const pickup = await schedulePickup([String(providerId)]);
      if (!pickup.ok) {
        return { ok: false, code: "pickup_failed", message: pickup.error.message, stepsRun };
      }
      const prevPickupRaw = (working["raw_last_payload"] as Record<string, unknown> | null) ?? {};
      const { data: updated } = await client
        .from("gstore_shipments")
        .update({
          shipment_status: "pickup_scheduled",
          pickup_scheduled_at: new Date().toISOString(),
          raw_last_payload: {
            ...prevPickupRaw,
            pickup_response: pickup.raw as Record<string, unknown>,
          },
        })
        .eq("id", shipmentId)
        .select("*")
        .single();
      working = (updated ?? working) as Record<string, unknown>;
      scheduleShipmentLifecycleNotification(shipmentId, "pickup_scheduled");
      stepsRun.push(step);
    }
  }

  const fresh = await latestShipment(client, orderId);
  return { ok: true, code: "pipeline_complete", stepsRun, shipment: fresh };
}

export function shipmentSnapshotFromRow(row: Record<string, unknown>): ShipmentCarrierSnapshot {
  return toCarrierSnapshot(row);
}

export { activeShipmentBlocksNewRow };