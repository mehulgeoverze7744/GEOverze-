/**
 * Maps historical Gstore order line slugs to canonical fulfillment rows.
 * Order records and display names are never rewritten — only logistics lookup.
 */

import type { FulfillmentRow } from "./shipmentEligibility.ts";

/** Legacy ORBIT slug retained on historical orders and price catalog. */
export const ORBIT_LEGACY_ORDER_SLUG = "new-age-tshirt" as const;

/** Canonical fulfillment / storefront logistics slug for ORBIT. */
export const ORBIT_CANONICAL_FULFILLMENT_SLUG = "orbit-tshirt" as const;

const FULFILLMENT_SLUG_ALIASES: Readonly<Record<string, string>> = {
  [ORBIT_LEGACY_ORDER_SLUG]: ORBIT_CANONICAL_FULFILLMENT_SLUG,
};

/** Resolve which `gstore_product_fulfillment.product_slug` row applies to an order line. */
export function resolveGstoreFulfillmentSlug(orderLineSlug: string): string {
  return FULFILLMENT_SLUG_ALIASES[orderLineSlug] ?? orderLineSlug;
}

/** Distinct DB slugs to load for a set of order line slugs (includes alias targets). */
export function fulfillmentSlugsToLoad(orderLineSlugs: string[]): string[] {
  const set = new Set<string>();
  for (const slug of orderLineSlugs) {
    set.add(slug);
    const resolved = resolveGstoreFulfillmentSlug(slug);
    if (resolved !== slug) set.add(resolved);
  }
  return [...set];
}

/**
 * Keyed by order line slug so eligibility and package aggregation use line slugs unchanged.
 */
export function indexFulfillmentRowsForOrderLines(
  rows: FulfillmentRow[],
  orderLineSlugs: string[],
): Map<string, FulfillmentRow> {
  const byCanonical = new Map(rows.map((row) => [row.product_slug, row]));
  const map = new Map<string, FulfillmentRow>();
  for (const lineSlug of orderLineSlugs) {
    const canonical = resolveGstoreFulfillmentSlug(lineSlug);
    const row = byCanonical.get(canonical) ?? byCanonical.get(lineSlug);
    if (row) map.set(lineSlug, row);
  }
  return map;
}