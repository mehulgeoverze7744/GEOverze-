import assert from "node:assert/strict";
import test from "node:test";

import {
  basicMembershipAccessLabel,
  checkoutRenewalDisclaimer,
  isOneTimeMembershipPlan,
  membershipCheckoutPriceLabel,
  shouldCreateRazorpayRecurringSubscription,
} from "./membershipPaymentModel.ts";

test("Basic is one-time; Pro is recurring", () => {
  assert.equal(isOneTimeMembershipPlan("basic"), true);
  assert.equal(isOneTimeMembershipPlan("pro"), false);
  assert.equal(shouldCreateRazorpayRecurringSubscription("basic"), false);
  assert.equal(shouldCreateRazorpayRecurringSubscription("pro"), true);
});

test("Basic checkout price label is one-time not per-month recurring", () => {
  const label = membershipCheckoutPriceLabel({
    chargeMinor: 9900,
    planTier: "basic",
    billingInterval: "monthly",
  });
  assert.match(label, /one-time/i);
  assert.doesNotMatch(label, /\/ month/);
});

test("Pro checkout price label keeps cadence", () => {
  const label = membershipCheckoutPriceLabel({
    chargeMinor: 39900,
    planTier: "pro",
    billingInterval: "monthly",
  });
  assert.match(label, /\/ month/);
});

test("Basic validity labels match configured period length", () => {
  assert.match(basicMembershipAccessLabel("monthly"), /1 month/);
  assert.match(basicMembershipAccessLabel("annual"), /1 year/);
});

test("Basic renewal disclaimer excludes AutoPay", () => {
  const copy = checkoutRenewalDisclaimer({
    planTier: "basic",
    billingInterval: "monthly",
    gateway: "razorpay",
    isUpgrade: false,
  });
  assert.match(copy, /One-time payment/i);
  assert.match(copy, /No automatic renewal/i);
  assert.doesNotMatch(copy, /mandate/i);
});

test("Pro renewal disclaimer mentions automatic renewal", () => {
  const copy = checkoutRenewalDisclaimer({
    planTier: "pro",
    billingInterval: "monthly",
    gateway: "razorpay",
    isUpgrade: false,
  });
  assert.match(copy, /renews automatically/i);
});