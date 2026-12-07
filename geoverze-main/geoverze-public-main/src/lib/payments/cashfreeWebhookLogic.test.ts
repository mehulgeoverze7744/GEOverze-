import assert from "node:assert/strict";
import test from "node:test";

import { shouldSkipProcessedWebhook } from "./razorpayWebhookLogic.ts";
import {
  cashfreeWebhookOutcome,
  extractCashfreeWebhookRefs,
  parseCashfreeWebhookEnvelope,
  resolveCashfreeWebhookEventId,
} from "./cashfreeWebhookLogic.ts";


test("duplicate Cashfree webhook events are skipped after processing", () => {
  assert.equal(shouldSkipProcessedWebhook({ processed: true }), true);
  assert.equal(shouldSkipProcessedWebhook({ processed: false }), false);
});

test("PAYMENT_SUCCESS_WEBHOOK is treated as paid", () => {
  assert.equal(cashfreeWebhookOutcome("PAYMENT_SUCCESS_WEBHOOK"), "paid");
  assert.equal(cashfreeWebhookOutcome("PAYMENT_FAILED_WEBHOOK"), "failed");
  assert.equal(cashfreeWebhookOutcome("REFUND_STATUS_WEBHOOK"), "refunded");
  assert.equal(cashfreeWebhookOutcome("UNKNOWN_EVENT"), "ignored");
});

test("extracts Cashfree order, payment and Gstore tags", () => {
  const envelope = parseCashfreeWebhookEnvelope(
    JSON.stringify({
      type: "PAYMENT_SUCCESS_WEBHOOK",
      event_time: "2026-01-01T00:00:00Z",
      data: {
        order: {
          order_id: "gvrzoabc",
          order_status: "PAID",
          order_tags: { gstore_order_id: "uuid-order", checkout: "gstore" },
        },
        payment: { cf_payment_id: "999", payment_status: "SUCCESS", payment_amount: 499 },
      },
    }),
  );
  assert.ok(envelope);
  const refs = extractCashfreeWebhookRefs(envelope!);
  assert.equal(refs.orderId, "gvrzoabc");
  assert.equal(refs.paymentId, "999");
  assert.equal(refs.gstoreOrderId, "uuid-order");
  assert.equal(refs.checkout, "gstore");
});

test("Cashfree event ids stay unique across duplicate payloads", () => {
  const envelope = { type: "PAYMENT_SUCCESS_WEBHOOK", event_time: "t1", data: { payment: { cf_payment_id: "1" } } };
  const a = resolveCashfreeWebhookEventId({ envelope, rawBodyHash: "aaa" });
  const b = resolveCashfreeWebhookEventId({
    envelope: { ...envelope, event_time: "t2" },
    rawBodyHash: "bbb",
  });
  assert.notEqual(a, b);
  assert.match(a, /^cf:/);
});
