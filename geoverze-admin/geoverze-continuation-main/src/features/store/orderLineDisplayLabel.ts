import { catalogMetaForSlug } from "@/features/commerce/shippingLogisticsCatalog";

import { resolveGstoreFulfillmentSlug } from "./gstoreFulfillmentSlug";
import type { OrderLine } from "./types";

export const PRODUCT_LABEL_UNAVAILABLE = "Product unavailable" as const;

/** Turn a slug into a human-readable label when catalogue metadata is absent. */
export function slugToReadableLabel(slug: string): string {
  const trimmed = slug.trim();
  if (!trimmed) return PRODUCT_LABEL_UNAVAILABLE;
  const direct = catalogMetaForSlug(trimmed);
  if (direct?.name) return direct.name;
  const canonical = resolveGstoreFulfillmentSlug(trimmed);
  const aliased = catalogMetaForSlug(canonical);
  if (aliased?.name) return aliased.name;
  return trimmed
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatOrderLineLabel(line: OrderLine): string {
  const name = line.name?.trim();
  if (name) return name;
  const slug = line.productSlug?.trim() || line.productId?.trim();
  if (slug) return slugToReadableLabel(slug);
  return PRODUCT_LABEL_UNAVAILABLE;
}

export function formatOrderLinesSummary(lines: OrderLine[]): string {
  if (lines.length === 0) return "—";
  return lines.map((line) => `${formatOrderLineLabel(line)} ×${line.quantity}`).join(", ");
}

/** Labels for `admin_get_gstore_order_shipping_detail` item JSON (snake_case). */
export function formatShipmentDetailItemLabel(item: Record<string, unknown>): string {
  const productName = item["product_name"];
  if (typeof productName === "string" && productName.trim()) return productName.trim();

  const productTitle = item["product_title"];
  if (typeof productTitle === "string" && productTitle.trim()) return productTitle.trim();

  const productSlug = item["product_slug"];
  if (typeof productSlug === "string" && productSlug.trim()) {
    return slugToReadableLabel(productSlug);
  }

  const sku = item["sku"];
  if (typeof sku === "string" && sku.trim()) return sku.trim();

  return PRODUCT_LABEL_UNAVAILABLE;
}