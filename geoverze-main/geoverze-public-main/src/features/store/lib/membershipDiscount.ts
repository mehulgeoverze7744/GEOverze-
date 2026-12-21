/**
 * Gstore membership discount math.
 *
 * Discount is applied once to the merchandise subtotal. Shipping is never
 * discounted. GST is not added while GST_ENABLED is false.
 */

export function clampDiscountBps(bps: number): number {
  if (!Number.isFinite(bps) || bps <= 0) return 0;
  return Math.min(10000, Math.trunc(bps));
}

/** Round half-up paise discount from inclusive subtotal and basis points. */
export function computeMembershipDiscountMinor(subtotalMinor: number, discountBps: number): number {
  const bps = clampDiscountBps(discountBps);
  if (subtotalMinor <= 0 || bps <= 0) return 0;
  return Math.round((subtotalMinor * bps) / 10000);
}

export function membershipDiscountLabel(discountBps: number): string | null {
  const bps = clampDiscountBps(discountBps);
  if (bps <= 0) return null;
  const pct = bps / 100;
  const shown = Number.isInteger(pct) ? String(pct) : pct.toFixed(1);
  return `${shown}% member discount`;
}
