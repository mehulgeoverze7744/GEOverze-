/** Round-half-up paise (or any integer minor unit) percentage discount. */
export function computePercentDiscountMinor(amountMinor: number, percent: number): number {
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) return 0;
  if (!Number.isFinite(percent) || percent <= 0) return 0;
  return Math.round((amountMinor * percent) / 100);
}

export function capCouponDiscountMinor(
  discountMinor: number,
  amountMinor: number,
  maxDiscountMinor: number,
): number {
  let discount = Math.max(0, Math.trunc(discountMinor));
  const amount = Math.max(0, Math.trunc(amountMinor));
  discount = Math.min(discount, amount);
  if (maxDiscountMinor > 0) {
    discount = Math.min(discount, Math.trunc(maxDiscountMinor));
  }
  return discount;
}

export function payableAfterDiscountMinor(amountMinor: number, discountMinor: number): number {
  return Math.max(0, Math.trunc(amountMinor) - Math.max(0, Math.trunc(discountMinor)));
}
