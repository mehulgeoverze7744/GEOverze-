import assert from "node:assert/strict";
import test from "node:test";

import { shouldRunPostPaymentGstoreEffects } from "./gstorePaymentShipmentSchedule.server.ts";

test("Razorpay-style Gstore success webhook schedules post-payment effects", () => {
  assert.equal(
    shouldRunPostPaymentGstoreEffects({
      paymentOutcome: "success",
      gstoreOrderId: "550e8400-e29b-41d4-a716-446655440000",
    }),
    true,
  );
});

test("Razorpay payment.failed does not schedule shipment", () => {
  assert.equal(
    shouldRunPostPaymentGstoreEffects({
      paymentOutcome: "failed",
      gstoreOrderId: "550e8400-e29b-41d4-a716-446655440000",
    }),
    false,
  );
});

test("Cashfree success uses the same scheduling gate as Razorpay", () => {
  assert.equal(
    shouldRunPostPaymentGstoreEffects({
      paymentOutcome: "success",
      gstoreOrderId: "order-from-cashfree",
    }),
    true,
  );
});

test("duplicate webhook delivery still passes the scheduling gate (idempotency is in orchestrator)", () => {
  const orderId = "same-order-twice";
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "success", gstoreOrderId: orderId }),
    true,
  );
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "success", gstoreOrderId: orderId }),
    true,
  );
});