import { supabase } from "@/lib/supabase/client";
import { throwOnError } from "@/lib/supabase/query";

import {
  invokeGstoreShipmentServerAction,
  usesGstoreShipmentServer,
} from "@/features/commerce/gstoreShipmentServerBridge";
import {
  fulfillmentSlugsToLoad,
  indexFulfillmentRowsForOrderLines,
} from "@/features/store/gstoreFulfillmentSlug";
import type {
  FulfillmentRow,
  GstoreShipmentAction,
  OrderShippingDetail,
  ShippingSummaryRow,
} from "@/features/store/shipment-types";

function parseJsonArray<T>(value: unknown): T[] {
  if (!value) return [];
  if (Array.isArray(value)) return value as T[];
  return [];
}

export async function fetchGstoreShippingSummaries(): Promise<ShippingSummaryRow[]> {
  const data = throwOnError(
    await supabase.rpc("admin_list_gstore_shipping_summaries"),
    "Failed to load shipment summaries",
  );
  return parseJsonArray<ShippingSummaryRow>(data);
}

export async function fetchGstoreOrderShippingDetail(orderId: string): Promise<OrderShippingDetail> {
  const data = throwOnError(
    await supabase.rpc("admin_get_gstore_order_shipping_detail", { p_order_id: orderId }),
    "Failed to load order shipping detail",
  );
  return normalizeOrderShippingDetailFulfillment(data as OrderShippingDetail);
}

/** Re-map fulfilment rows onto order line slugs (ORBIT legacy alias, lookup-only). */
export function normalizeOrderShippingDetailFulfillment(detail: OrderShippingDetail): OrderShippingDetail {
  const items = detail.items ?? [];
  const lineSlugs = items.map((item) => String(item["product_slug"] ?? "")).filter(Boolean);
  const rows = detail.fulfillment ?? [];
  const loadSlugs = fulfillmentSlugsToLoad(lineSlugs);
  const catalogRows = rows.filter((row) => loadSlugs.includes(row.product_slug));
  const extraFromRpc = rows.filter((row) => lineSlugs.includes(row.product_slug));
  const mergedCatalog = [
    ...catalogRows,
    ...extraFromRpc.filter((r) => !catalogRows.some((c) => c.product_slug === r.product_slug)),
  ];
  const byLine = indexFulfillmentRowsForOrderLines(mergedCatalog, lineSlugs);
  const fulfillment = lineSlugs.map((slug) => byLine.get(slug)).filter(Boolean) as FulfillmentRow[];
  return { ...detail, fulfillment };
}

export async function runGstoreShipmentAction(orderId: string, action: GstoreShipmentAction) {
  if (usesGstoreShipmentServer(action)) {
    return invokeGstoreShipmentServerAction(orderId, action);
  }
  return throwOnError(
    await supabase.rpc("admin_gstore_shipment_action", {
      p_order_id: orderId,
      p_action: action,
      p_payload: {},
    }),
    `Shipment action failed (${action})`,
  ) as {
    ok: boolean;
    code?: string;
    message?: string;
    shipment?: Record<string, unknown>;
  };
}

export async function fetchGstoreShippingLogisticsCatalog() {
  const data = throwOnError(
    await supabase.rpc("admin_list_gstore_shipping_logistics_catalog"),
    "Failed to load shipping logistics catalogue",
  );
  return data;
}

export async function upsertGstoreProductFulfillment(input: {
  product_slug: string;
  weight_g: number | null;
  length_cm: number | null;
  breadth_cm: number | null;
  height_cm: number | null;
  hsn_code: string | null;
  requires_shipping?: boolean;
  admin_notes?: string;
}) {
  return throwOnError(
    await supabase.rpc("admin_upsert_gstore_product_fulfillment", {
      p_product_slug: input.product_slug,
      p_weight_g: input.weight_g,
      p_length_cm: input.length_cm,
      p_breadth_cm: input.breadth_cm,
      p_height_cm: input.height_cm,
      p_hsn_code: input.hsn_code,
      p_requires_shipping: input.requires_shipping ?? true,
      p_admin_notes: input.admin_notes ?? "",
    }),
    "Failed to save fulfillment metadata",
  );
}