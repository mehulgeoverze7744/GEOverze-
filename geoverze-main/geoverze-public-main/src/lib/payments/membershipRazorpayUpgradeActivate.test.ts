import assert from "node:assert/strict";
import test from "node:test";

import { assertCapturedPayment } from "./razorpayCrypto.ts";
import { normalizeRazorpayPaymentId } from "./membershipRazorpayReconcileLogic.ts";

test("upgrade captured order payment passes ₹395 amount check", () => {
  const result = assertCapturedPayment(
    {
      status: "captured",
      amount: 39500,
      currency: "INR",
      orderId: "order_UDlsPWJ5WfoQAJ",
      captured: true,
    },
    { amountMinor: 39500, currency: "INR", orderId: "order_UDlsPWJ5WfoQAJ" },
  );
  assert.equal(result.ok, true);
});

test("upgrade captured order payment passes ₹300 prorated amount check", () => {
  const result = assertCapturedPayment(
    {
      status: "captured",
      amount: 30000,
      currency: "INR",
      orderId: "order_UDu1CoIdBNyWKE",
      captured: true,
    },
    { amountMinor: 30000, currency: "INR", orderId: "order_UDu1CoIdBNyWKE" },
  );
  assert.equal(result.ok, true);
});

test("authorized upgrade payment is not treated as captured", () => {
  const result = assertCapturedPayment(
    {
      status: "authorized",
      amount: 39500,
      currency: "INR",
      orderId: "order_1",
      captured: false,
    },
    { amountMinor: 39500, currency: "INR", orderId: "order_1" },
  );
  assert.equal(result.ok, false);
});

test("placeholder upgrade provider ids are not Razorpay pay ids", () => {
  assert.equal(normalizeRazorpayPaymentId("rzp_upg_pay_abc"), null);
  assert.equal(normalizeRazorpayPaymentId("pay_UDlszKmdPyMWQu"), "pay_UDlszKmdPyMWQu");
});

test("billing history labels internal upgrade placeholders as awaiting confirmation", async () => {
  const { formatBillingPaymentReference, isInternalUpgradePaymentPlaceholder } = await import(
    "../../features/pricing/lib/billingHistoryDisplay.ts"
  );
  assert.equal(isInternalUpgradePaymentPlaceholder("rzp_upg_pay_x"), true);
  assert.equal(
    formatBillingPaymentReference("rzp_upg_pay_x", null, "pending"),
    "Awaiting payment confirmation",
  );
});