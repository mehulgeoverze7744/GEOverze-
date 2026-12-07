import assert from "node:assert/strict";
import test from "node:test";

import {
  getConfiguredPrimaryGateway,
  getConfiguredSecondaryGateway,
  getPaymentEnvironment,
  isPaymentLiveEnabled,
} from "./gatewayRuntime.ts";

test("this implementation never enables live payment charges", () => {
  assert.equal(isPaymentLiveEnabled(), false);
  assert.equal(getPaymentEnvironment(), "sandbox");
});

test("Cashfree is the configured primary gateway by default", () => {
  const prevPrimary = process.env["PRIMARY_PAYMENT_GATEWAY"];
  const prevSecondary = process.env["SECONDARY_PAYMENT_GATEWAY"];
  delete process.env["PRIMARY_PAYMENT_GATEWAY"];
  delete process.env["SECONDARY_PAYMENT_GATEWAY"];
  assert.equal(getConfiguredPrimaryGateway(), "cashfree");
  assert.equal(getConfiguredSecondaryGateway(), "razorpay");
  if (prevPrimary) process.env["PRIMARY_PAYMENT_GATEWAY"] = prevPrimary;
  if (prevSecondary) process.env["SECONDARY_PAYMENT_GATEWAY"] = prevSecondary;
});
