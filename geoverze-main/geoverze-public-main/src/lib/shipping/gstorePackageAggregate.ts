import { resolveGstoreFulfillmentSlug } from "./gstoreFulfillmentSlug.ts";
import type { FulfillmentRow } from "./shipmentEligibility.ts";

export type PackLine = { product_slug: string; quantity: number };

/** Sum packed weight and outer dimensions from configured fulfillment rows (never invented). */
export function aggregatePackageFromOrderLines(
  lines: PackLine[],
  fulfillmentBySlug: Map<string, FulfillmentRow>,
): { weightG: number; lengthCm: number; breadthCm: number; heightCm: number } {
  let weightG = 0;
  let maxL = 0;
  let maxB = 0;
  let sumH = 0;
  for (const line of lines) {
    const row =
      fulfillmentBySlug.get(line.product_slug) ??
      fulfillmentBySlug.get(resolveGstoreFulfillmentSlug(line.product_slug));
    if (!row?.requires_shipping) continue;
    const qty = Math.max(1, Number(line.quantity) || 1);
    weightG += Number(row.weight_g ?? 0) * qty;
    maxL = Math.max(maxL, Number(row.length_cm ?? 0));
    maxB = Math.max(maxB, Number(row.breadth_cm ?? 0));
    sumH += Number(row.height_cm ?? 0) * qty;
  }
  return {
    weightG,
    lengthCm: maxL,
    breadthCm: maxB,
    heightCm: sumH > 0 ? sumH : 0,
  };
}