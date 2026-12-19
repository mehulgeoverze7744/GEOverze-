/**
 * Basic = one-time payment (no AutoPay). Pro+ = recurring subscription checkout.
 */

import type { BillingCycle } from "../data/plans";

export function isOneTimeMembershipPlan(planTier: string): boolean {
  return planTier === "basic";
}

/** Access period granted by a single Basic purchase (not payment recurrence). */
export function basicMembershipAccessLabel(billingInterval: BillingCycle): string {
  return billingInterval === "annual" ? "1 year of Basic access" : "1 month of Basic access";
}

export function shouldCreateRazorpayRecurringSubscription(planTier: string): boolean {
  return !isOneTimeMembershipPlan(planTier);
}

export function membershipCheckoutPriceLabel(input: {
  chargeMinor: number;
  planTier: string;
  billingInterval: BillingCycle;
}): string {
  const rupees = (input.chargeMinor / 100).toLocaleString("en-IN");
  if (isOneTimeMembershipPlan(input.planTier)) {
    return `₹${rupees} one-time (${basicMembershipAccessLabel(input.billingInterval)})`;
  }
  const cadence = input.billingInterval === "annual" ? "year" : "month";
  return `₹${rupees} / ${cadence}`;
}

export function checkoutRenewalDisclaimer(input: {
  planTier: string;
  billingInterval: BillingCycle;
  gateway: "razorpay" | "cashfree";
  isUpgrade: boolean;
}): string {
  if (input.isUpgrade) return "";
  if (isOneTimeMembershipPlan(input.planTier)) {
    return `One-time payment. No automatic renewal. You receive ${basicMembershipAccessLabel(input.billingInterval).toLowerCase()} after successful payment.`;
  }
  if (input.gateway === "razorpay") {
    return "Pro membership renews automatically each billing period when you complete the Razorpay recurring mandate. Cancel anytime from billing.";
  }
  return "Pro membership renews automatically when you authorise the Cashfree recurring mandate. Cancel anytime from billing.";
}

export function checkoutTermsChargeAuthorisation(input: {
  planTier: string;
  priceDisplay: string;
  gstUiEnabled: boolean;
  isUpgrade: boolean;
  upgradeTodayRupees?: string;
  renewsAfterUpgrade?: string;
}): string {
  if (input.isUpgrade && input.upgradeTodayRupees) {
    const tail = input.renewsAfterUpgrade ? `, then ${input.renewsAfterUpgrade}.` : ".";
    return input.gstUiEnabled
      ? `, and I authorise GVRZE to charge ${input.upgradeTodayRupees} today as a prorated upgrade payment (incl. GST)${tail}`
      : `, and I authorise GVRZE to charge ${input.upgradeTodayRupees} today as a prorated upgrade payment${tail}`;
  }
  if (isOneTimeMembershipPlan(input.planTier)) {
    return input.gstUiEnabled
      ? `, and I authorise GVRZE to charge ${input.priceDisplay} as a one-time payment (incl. GST). There is no automatic renewal.`
      : `, and I authorise GVRZE to charge ${input.priceDisplay} as a one-time payment. There is no automatic renewal.`;
  }
  return input.gstUiEnabled
    ? `, and I authorise GVRZE to charge ${input.priceDisplay} (incl. GST). My Pro membership renews automatically until I cancel.`
    : `, and I authorise GVRZE to charge ${input.priceDisplay}. My Pro membership renews automatically until I cancel.`;
}