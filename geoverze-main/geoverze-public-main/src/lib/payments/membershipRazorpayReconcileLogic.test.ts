import assert from "node:assert/strict";
import test from "node:test";

import { shouldReleaseMembershipCheckout } from "./membershipRazorpayReconcileLogic.ts";

test("shouldReleaseMembershipCheckout when billing failed on pending sub", () => {
  assert.equal(
    shouldReleaseMembershipCheckout({
      dbSubscriptionStatus: "pending",
      latestBillingStatus: "failed",
    }),
    true,
  );
});

test("shouldReleaseMembershipCheckout when Razorpay payment failed", () => {
  assert.equal(
    shouldReleaseMembershipCheckout({
      dbSubscriptionStatus: "incomplete",
      latestBillingStatus: "pending",
      razorpayPaymentStatus: "failed",
    }),
    true,
  );
});

test("shouldReleaseMembershipCheckout when Razorpay subscription halted", () => {
  assert.equal(
    shouldReleaseMembershipCheckout({
      dbSubscriptionStatus: "pending",
      latestBillingStatus: "pending",
      razorpaySubscriptionStatus: "halted",
    }),
    true,
  );
});

test("shouldReleaseMembershipCheckout keeps in-flight pending attempt", () => {
  assert.equal(
    shouldReleaseMembershipCheckout({
      dbSubscriptionStatus: "pending",
      latestBillingStatus: "pending",
      razorpayPaymentStatus: "authorized",
      razorpaySubscriptionStatus: "authenticated",
    }),
    false,
  );
});