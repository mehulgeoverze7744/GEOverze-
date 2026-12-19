import assert from "node:assert/strict";
import test from "node:test";

import { hmacSha256Hex, verifyRazorpayWebhookSignature } from "./razorpayCrypto.ts";
import { shouldRunPostPaymentGstoreEffects } from "../shipping/gstorePaymentShipmentSchedule.server.ts";
import {
  extractGstoreWebhookRefs,
  isRecurringRazorpaySubscriptionRef,
  RAZORPAY_PAYMENT_CAPTURE_EVENTS,
  RAZORPAY_PAYMENT_OUTCOME_EVENTS,
  shouldProcessGstoreWebhookEvent,
} from "./razorpayWebhookLogic.ts";

test("signature verification accepts valid HMAC webhook", () => {
  const secret = "whsec_test_only";
  const body = '{"event":"payment.captured","payload":{}}';
  const sig = hmacSha256Hex(secret, body);
  assert.equal(
    verifyRazorpayWebhookSignature({ webhookSecret: secret, rawBody: body, signature: sig }),
    true,
  );
});

test("signature verification rejects tampered body and missing signature pairs", () => {
  const secret = "whsec_test_only";
  const body = '{"event":"payment.captured"}';
  const sig = hmacSha256Hex(secret, body);
  assert.equal(
    verifyRazorpayWebhookSignature({
      webhookSecret: secret,
      rawBody: '{"event":"payment.failed"}',
      signature: sig,
    }),
    false,
  );
  assert.equal(
    verifyRazorpayWebhookSignature({ webhookSecret: secret, rawBody: body, signature: "" }),
    false,
  );
});

test("supported payment outcome events include authorized without capture activation", () => {
  assert.equal(RAZORPAY_PAYMENT_OUTCOME_EVENTS.has("payment.authorized"), true);
  assert.equal(RAZORPAY_PAYMENT_CAPTURE_EVENTS.has("payment.authorized"), false);
});

test("Gstore events skip membership commerce webhooks", () => {
  const membershipCaptured = {
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_m",
          order_id: "order_m",
          notes: { checkout: "membership", internal_subscription_id: "sub-uuid" },
        },
      },
    },
  };
  assert.equal(shouldProcessGstoreWebhookEvent("payment.captured", membershipCaptured), false);

  const gstoreCaptured = {
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_g",
          order_id: "order_g",
          captured: true,
          status: "captured",
          notes: { order_id: "gstore-uuid" },
        },
      },
    },
  };
  assert.equal(shouldProcessGstoreWebhookEvent("payment.captured", gstoreCaptured), true);
  assert.equal(shouldProcessGstoreWebhookEvent("payment.failed", gstoreCaptured), true);
});

test("Razorpay Node path: captured Gstore payment passes post-payment scheduling gate", () => {
  const envelope = {
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_g",
          order_id: "order_g",
          captured: true,
          status: "captured",
          notes: { order_id: "550e8400-e29b-41d4-a716-446655440000" },
        },
      },
    },
  };
  assert.equal(shouldProcessGstoreWebhookEvent("payment.captured", envelope), true);
  const refs = extractGstoreWebhookRefs(envelope);
  assert.equal(
    shouldRunPostPaymentGstoreEffects({
      paymentOutcome: "success",
      gstoreOrderId: refs.gstoreOrderId,
    }),
    true,
  );
});

test("Razorpay Node path: failed Gstore payment does not pass scheduling gate", () => {
  assert.equal(
    shouldRunPostPaymentGstoreEffects({
      paymentOutcome: "failed",
      gstoreOrderId: "550e8400-e29b-41d4-a716-446655440000",
    }),
    false,
  );
});

test("recurring Razorpay subscription ids are distinguished from one-time orders", () => {
  assert.equal(isRecurringRazorpaySubscriptionRef("sub_abc"), true);
  assert.equal(isRecurringRazorpaySubscriptionRef("order_abc"), false);
  assert.equal(isRecurringRazorpaySubscriptionRef(null), false);
});