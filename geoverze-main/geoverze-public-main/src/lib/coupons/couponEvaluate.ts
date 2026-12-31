import { capCouponDiscountMinor, computePercentDiscountMinor } from "./couponMath.ts";
import type {
  GvrzeCouponCheckoutType,
  GvrzeCouponQuote,
  GvrzeCouponSettings,
} from "./couponTypes.ts";

export type CouponEvaluateInput = {
  settings: GvrzeCouponSettings;
  checkoutType: GvrzeCouponCheckoutType;
  code: string;
  username: string;
  ownerUserId: string;
  percent: number;
  amountMinor: number;
  redeemerUserId: string | null;
  isNewCustomer: boolean;
  capturedCount: number;
  reservedCount: number;
  capturedByRedeemer: number;
  reservedByRedeemer: number;
  ownerDisabled: boolean;
  /** When true, any signed-in or guest customer may redeem (configured promo codes). */
  sharedPromo?: boolean;
  promoCheckoutTypes?: GvrzeCouponCheckoutType[];
  promoStartsAt?: string | null;
  promoExpiresAt?: string | null;
  promoMaxTotalRedemptions?: number | null;
  promoMaxRedemptionsPerUser?: number | null;
  now?: Date;
};

export function evaluateGvrzeCoupon(
  input: CouponEvaluateInput,
): GvrzeCouponQuote | { error: string } {
  const now = input.now ?? new Date();
  const { settings, checkoutType, percent } = input;

  if (!settings.enabled) {
    return { error: "Coupons are currently disabled." };
  }
  if (!input.sharedPromo && input.ownerDisabled) {
    return { error: "This coupon is disabled." };
  }
  if (checkoutType === "gstore" && !settings.gstoreEnabled) {
    return { error: "Coupons are not available for Gstore checkout." };
  }
  if (checkoutType === "membership" && !settings.membershipEnabled) {
    return { error: "Coupons are not available for membership checkout." };
  }
  if (input.promoCheckoutTypes) {
    if (!input.promoCheckoutTypes.includes(checkoutType)) {
      return { error: "This coupon cannot be used on this checkout." };
    }
  } else if (!settings.eligibleCheckoutTypes.includes(checkoutType)) {
    return { error: "This coupon cannot be used on this checkout." };
  }

  const startsAt = input.promoStartsAt ?? settings.startsAt;
  const expiresAt = input.promoExpiresAt ?? settings.expiresAt;
  if (startsAt && now < new Date(startsAt)) {
    return { error: "This coupon is not active yet." };
  }
  if (expiresAt && now > new Date(expiresAt)) {
    return { error: "This coupon has expired." };
  }
  if (!Number.isInteger(percent) || percent <= 0) {
    return { error: "Invalid discount percentage." };
  }
  if (percent > settings.maxDiscountPercent) {
    return { error: `Discount cannot exceed ${settings.maxDiscountPercent}%.` };
  }
  if (!settings.allowedDiscountPercents.includes(percent)) {
    return { error: `${percent}% is not an authorised discount percentage.` };
  }
  if (settings.minPurchaseMinor > 0 && input.amountMinor < settings.minPurchaseMinor) {
    return { error: "This order does not meet the minimum purchase for a coupon." };
  }
  if (settings.customerEligibility === "new" && !input.isNewCustomer) {
    return { error: "This coupon is only for new customers." };
  }
  if (settings.customerEligibility === "existing" && input.isNewCustomer) {
    return { error: "This coupon is only for existing customers." };
  }

  if (
    !input.sharedPromo &&
    settings.usernameSpecificEnabled &&
    !settings.sharedCouponsEnabled
  ) {
    if (!input.redeemerUserId) {
      return { error: "Sign in to use your personal coupon." };
    }
    if (input.redeemerUserId !== input.ownerUserId) {
      return { error: "This coupon belongs to another customer." };
    }
  }

  const usageTotal = input.capturedCount + input.reservedCount;
  const maxTotal =
    input.promoMaxTotalRedemptions ?? settings.maxTotalRedemptions;
  if (maxTotal != null && usageTotal >= maxTotal) {
    return { error: "This coupon has reached its redemption limit." };
  }
  const perUser = input.capturedByRedeemer + input.reservedByRedeemer;
  const maxPerUser =
    input.promoMaxRedemptionsPerUser ?? settings.maxRedemptionsPerUser;
  if (maxPerUser != null && maxPerUser > 0 && perUser >= maxPerUser) {
    return { error: "You have already used this coupon." };
  }

  const rawDiscount = computePercentDiscountMinor(input.amountMinor, percent);
  const discountMinor = capCouponDiscountMinor(
    rawDiscount,
    input.amountMinor,
    settings.maxDiscountMinor,
  );
  if (discountMinor <= 0) {
    return { error: "This coupon does not change the payable amount." };
  }

  const payableMinor = input.amountMinor - discountMinor;
  return {
    valid: true,
    code: input.code,
    username: input.username,
    ownerUserId: input.ownerUserId,
    percent,
    discountMinor,
    amountMinor: input.amountMinor,
    payableMinor,
    checkoutType,
    message: `${percent}% discount applied.`,
  };
}
