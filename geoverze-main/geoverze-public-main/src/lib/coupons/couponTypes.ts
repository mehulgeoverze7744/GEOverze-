export const GVRZE_COUPON_CHECKOUT_TYPES = ["gstore", "membership"] as const;
export type GvrzeCouponCheckoutType = (typeof GVRZE_COUPON_CHECKOUT_TYPES)[number];

export const GVRZE_COUPON_CUSTOMER_ELIGIBILITY = ["all", "new", "existing"] as const;
export type GvrzeCouponCustomerEligibility = (typeof GVRZE_COUPON_CUSTOMER_ELIGIBILITY)[number];

export const GVRZE_COUPON_REDEMPTION_STATUSES = ["reserved", "captured", "released"] as const;
export type GvrzeCouponRedemptionStatus = (typeof GVRZE_COUPON_REDEMPTION_STATUSES)[number];

export type GvrzeCouponOwner = {
  userId: string;
  username: string;
};

export type GvrzeCouponSettings = {
  enabled: boolean;
  gstoreEnabled: boolean;
  membershipEnabled: boolean;
  usernameSpecificEnabled: boolean;
  sharedCouponsEnabled: boolean;
  defaultDiscountPercent: number;
  allowedDiscountPercents: number[];
  maxDiscountPercent: number;
  minPurchaseMinor: number;
  maxDiscountMinor: number;
  startsAt: string | null;
  expiresAt: string | null;
  maxTotalRedemptions: number | null;
  maxRedemptionsPerUser: number;
  customerEligibility: GvrzeCouponCustomerEligibility;
  eligibleCheckoutTypes: GvrzeCouponCheckoutType[];
};

export const DEFAULT_GVRZE_COUPON_SETTINGS: GvrzeCouponSettings = {
  enabled: true,
  gstoreEnabled: true,
  membershipEnabled: true,
  usernameSpecificEnabled: true,
  sharedCouponsEnabled: false,
  defaultDiscountPercent: 20,
  allowedDiscountPercents: [5, 10, 15, 20, 25],
  maxDiscountPercent: 50,
  minPurchaseMinor: 0,
  maxDiscountMinor: 0,
  startsAt: null,
  expiresAt: null,
  maxTotalRedemptions: null,
  maxRedemptionsPerUser: 1,
  customerEligibility: "all",
  eligibleCheckoutTypes: ["gstore", "membership"],
};

export type GvrzeCouponQuote = {
  valid: boolean;
  code: string;
  username: string;
  ownerUserId: string;
  percent: number;
  discountMinor: number;
  amountMinor: number;
  payableMinor: number;
  checkoutType: GvrzeCouponCheckoutType;
  message: string;
};

export type GvrzeCouponQuoteFailure = {
  valid: false;
  code: string;
  error: string;
};
