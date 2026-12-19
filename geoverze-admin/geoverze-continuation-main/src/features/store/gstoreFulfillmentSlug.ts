/**
 * Lookup-only alias from historical order line slugs to canonical fulfilment rows.
 * Never mutates order records.
 */

import type { FulfillmentRow } from "@/features/store/shipment-types";

export const ORBIT_LEGACY_ORDER_SLUG = "new-age-tshirt" as const;
export const ORBIT_CANONICAL_FULFILLMENT_SLUG = "orbit-tshirt" as const;

const FULFILLMENT_SLUG_ALIASES: Readonly<Record<string, string>> = {
  [ORBIT_LEGACY_ORDER_SLUG]: ORBIT_CANONICAL_FULFILLMENT_SLUG,
};

export function resolveGstoreFulfillmentSlug(orderLineSlug: string): string {
  return FULFILLMENT_SLUG_ALIASES[orderLineSlug] ?? orderLineSlug;
}

export function fulfillmentSlugsToLoad(orderLineSlugs: string[]): string[] {
  const set = new Set<string>();
  for (const slug of orderLineSlugs) {
    set.add(slug);
    const resolved = resolveGstoreFulfillmentSlug(slug);
    if (resolved !== slug) set.add(resolved);
  }
  return [...set];
}

export function indexFulfillmentRowsForOrderLines(
  rows: FulfillmentRow[],
  orderLineSlugs: string[],
): Map<string, FulfillmentRow> {
  const byCanonical = new Map(rows.map((row) => [row.product_slug, row]));
  const map = new Map<string, FulfillmentRow>();
  for (const lineSlug of orderLineSlugs) {
    const canonical = resolveGstoreFulfillmentSlug(lineSlug);
    const row = byCanonical.get(canonical) ?? byCanonical.get(lineSlug);
    if (row) {
      map.set(lineSlug, { ...row, product_slug: lineSlug });
    }
  }
  return map;
}

export function orderLogisticsIncomplete(
  lineSlugs: string[],
  rowsByLineSlug: Map<string, FulfillmentRow>,
): boolean {
  for (const slug of lineSlugs) {
    const row = rowsByLineSlug.get(slug);
    if (!row || (row.requires_shipping && !row.logistics_ready)) return true;
  }
  return false;
}