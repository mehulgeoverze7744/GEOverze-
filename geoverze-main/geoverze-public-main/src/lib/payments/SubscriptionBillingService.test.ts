import assert from "node:assert/strict";
import test from "node:test";

import {
  isAutomaticRenewal,
  renewalCopy,
  resolveSubscriptionBillingPath,
} from "./SubscriptionBillingService.ts";

test("automatic path is used only when the provider created a recurring mandate", () => {
  assert.equal(
    resolveSubscriptionBillingPath({
      provider: "cashfree",
      providerSupportsRecurring: true,
      recurringCreated: true,
    }),
    "automatic",
  );
  assert.equal(
    resolveSubscriptionBillingPath({
      provider: "cashfree",
      providerSupportsRecurring: true,
      recurringCreated: false,
    }),
    "manual",
  );
  assert.equal(
    resolveSubscriptionBillingPath({
      requested: "manual",
      provider: "razorpay",
      providerSupportsRecurring: true,
      recurringCreated: true,
    }),
    "manual",
  );
});

test("manual copy never claims automatic renewal", () => {
  assert.match(renewalCopy("manual", "monthly"), /renew manually/i);
  assert.equal(isAutomaticRenewal("manual"), false);
  assert.equal(isAutomaticRenewal("automatic"), true);
});
