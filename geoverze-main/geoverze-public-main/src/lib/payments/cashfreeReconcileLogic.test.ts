import assert from "node:assert/strict";
import test from "node:test";

import {
  cashfreeReadyForCaptureFulfillment,
  cashfreeReadyForMembershipActivation,
  decideCashfreeReconcile,
  mapCashfreeOrderStatus,
  mapCashfreePaymentStatus,
} from "./cashfreeReconcileLogic.ts";

test("maps official Cashfree order and payment statuses", () => {
  assert.equal(mapCashfreeOrderStatus("PAID"), "paid");
  assert.equal(mapCashfreeOrderStatus("ACTIVE"), "pending");
  assert.equal(mapCashfreeOrderStatus("EXPIRED"), "expired");
  assert.equal(mapCashfreePaymentStatus("SUCCESS"), "paid");
  assert.equal(mapCashfreePaymentStatus("FAILED"), "failed");
  assert.equal(mapCashfreePaymentStatus("AUTHORIZED"), "authorized");
  assert.equal(mapCashfreePaymentStatus("PENDING"), "pending");
  assert.equal(mapCashfreePaymentStatus("USER_DROPPED"), "failed");
});

test("successful Cashfree payment requires PAID order and SUCCESS payment", () => {
  const order = { order_status: "PAID", order_amount: 99 };
  const payment = { cf_payment_id: "123", payment_status: "SUCCESS", payment_amount: 99 };
  assert.equal(cashfreeReadyForCaptureFulfillment(order, payment), true);
  assert.equal(cashfreeReadyForMembershipActivation(order, payment), true);
});

test("AUTHORIZED is not treated as captured fulfillment", () => {
  const order = { order_status: "ACTIVE" };
  const payment = { cf_payment_id: "123", payment_status: "AUTHORIZED" };
  assert.equal(cashfreeReadyForCaptureFulfillment(order, payment), false);
});

test("reconcile activates on delayed SUCCESS webhook equivalent", () => {
  const decision = decideCashfreeReconcile({
    order: { order_status: "PAID", order_amount: 99 },
    payments: [{ cf_payment_id: "pay_1", payment_status: "SUCCESS", payment_amount: 99 }],
    expectedAmountMinor: 9900,
  });
  assert.equal(decision.action, "activate");
  if (decision.action === "activate") assert.equal(decision.paymentId, "pay_1");
});

test("reconcile waits while Cashfree is still pending", () => {
  const decision = decideCashfreeReconcile({
    order: { order_status: "ACTIVE" },
    payments: [{ cf_payment_id: "pay_1", payment_status: "PENDING" }],
    expectedAmountMinor: 9900,
  });
  assert.equal(decision.action, "wait");
});

test("reconcile fails USER_DROPPED and FAILED payments", () => {
  const decision = decideCashfreeReconcile({
    order: { order_status: "ACTIVE" },
    payments: [{ cf_payment_id: "pay_1", payment_status: "FAILED", payment_message: "declined" }],
    expectedAmountMinor: 9900,
  });
  assert.equal(decision.action, "fail");
});
