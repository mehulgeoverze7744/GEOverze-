import assert from "node:assert/strict";
import test from "node:test";

import { assertCapturedPayment } from "./razorpayCrypto.ts";
import { normalizeRazorpayPaymentId } from "./membershipRazorpayReconcileLogic.ts";

test("normalizeRazorpayPaymentId accepts production pay_ ids", () => {
  assert.equal(normalizeRazorpayPaymentId("pay_UDpzaTest"), "pay_UDpzaTest");
  assert.equal(normalizeRazorpayPaymentId("rzp_pending_x"), null);
});

test("captured Basic order payment passes amount and order checks", () => {
  const result = assertCapturedPayment(
    {
      status: "captured",
      amount: 9900,
      currency: "INR",
      orderId: "order_UDpzaN46j0RxWZ",
      captured: true,
    },
    { amountMinor: 9900, currency: "INR", orderId: "order_UDpzaN46j0RxWZ" },
  );
  assert.equal(result.ok, true);
});

test("authorized payment is not treated as captured for activation", () => {
  const result = assertCapturedPayment(
    {
      status: "authorized",
      amount: 9900,
      currency: "INR",
      orderId: "order_1",
      captured: false,
    },
    { amountMinor: 9900, currency: "INR", orderId: "order_1" },
  );
  assert.equal(result.ok, false);
});