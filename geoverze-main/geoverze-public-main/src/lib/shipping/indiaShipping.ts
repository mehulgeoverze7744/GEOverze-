/**
 * Gstore physical fulfilment — India-only shipping policy (customer-facing + validation).
 */

export const INDIA_SHIPPING_ONLY_MESSAGE =
  "We currently deliver across India only. International shipping is not available at this time.";

export const INDIA_SHIPPING_SHORT = "Currently shipping within India only.";

export function isIndiaShippingDestination(country: string): boolean {
  const c = country.trim().toLowerCase();
  return c === "india" || c === "in";
}