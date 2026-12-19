import assert from "node:assert/strict";
import test from "node:test";

import { shouldRunPostPaymentGstoreEffects } from "../shipping/gstorePaymentShipmentSchedule.server.ts";

import { CASHFREE_PAYMENT_FAILED_TYPES, CASHFREE_PAYMENT_SUCCESS_TYPES } from "./cashfreeWebhookLogic.ts";

function cashfreeOutcome(eventType: string): "success" | "failed" {
  if (CASHFREE_PAYMENT_SUCCESS_TYPES.has(eventType)) return "success";
  if (CASHFREE_PAYMENT_FAILED_TYPES.has(eventType)) return "failed";
  return "failed";
}

test("Cashfree PAYMENT_SUCCESS_WEBHOOK schedules post-payment effects gate", () => {
  assert.equal(
    shouldRunPostPaymentGstoreEffects({
      paymentOutcome: cashfreeOutcome("PAYMENT_SUCCESS_WEBHOOK"),
      gstoreOrderId: "order-1",
    }),
    true,
  );
});

test("Cashfree PAYMENT_FAILED_WEBHOOK does not schedule shipments", () => {
  assert.equal(
    shouldRunPostPaymentGstoreEffects({
      paymentOutcome: cashfreeOutcome("PAYMENT_FAILED_WEBHOOK"),
      gstoreOrderId: "order-1",
    }),
    false,
  );
});

test("Cashfree duplicate success delivery passes scheduling gate; orchestrator dedupes shipment", () => {
  const orderId = "order-dup";
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "success", gstoreOrderId: orderId }),
    true,
  );
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "success", gstoreOrderId: orderId }),
    true,
  );
});