import assert from "node:assert/strict";
import test from "node:test";

import {
  isInternalRazorpayPendingPlaceholder,
  normalizeRazorpayPaymentId,
  paymentReadyForMembershipActivation,
  pickVerifiedOrderPayment,
  resolveReconcileEventType,
} from "./membershipRazorpayReconcileLogic.ts";

test("paymentReadyForMembershipActivation requires captured payment", () => {
  assert.equal(
    paymentReadyForMembershipActivation({
      id: "pay_test",
      status: "authorized",
      captured: false,
    }),
    false,
  );
  assert.equal(
    paymentReadyForMembershipActivation({
      id: "pay_test",
      status: "captured",
      captured: true,
    }),
    true,
  );
  assert.equal(
    paymentReadyForMembershipActivation({
      id: "pay_test",
      status: "created",
      captured: false,
    }),
    false,
  );
});

test("resolveReconcileEventType waits when payment is only authorized", () => {
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "active",
      payment: { status: "authorized", captured: false, id: "pay_1" },
    }),
    null,
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "authenticated",
      payment: { status: "authorized", captured: false },
    }),
    null,
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "active",
      payment: { status: "captured", captured: true } as never,
    }),
    "subscription.activated",
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "pending",
      payment: { status: "captured", captured: true } as never,
    }),
    "subscription.charged",
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "active",
      payment: null,
    }),
    "subscription.activated",
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "active",
      payment: null,
      requireVerifiedPayment: true,
    }),
    null,
  );
});

test("pickVerifiedOrderPayment prefers amount-matched captured payment", () => {
  const picked = pickVerifiedOrderPayment(
    [
      { id: "pay_a", status: "captured", captured: true, amount: 9900 },
      { id: "pay_b", status: "captured", captured: true, amount: 19900 },
    ],
    9900,
  );
  assert.equal(picked?.id, "pay_a");
});

test("normalizeRazorpayPaymentId rejects internal placeholders", () => {
  assert.equal(
    isInternalRazorpayPendingPlaceholder("rzp_pending_aee74265-9b9b-4256-8fe3-ccd7dd9bbb0c"),
    true,
  );
  assert.equal(normalizeRazorpayPaymentId("rzp_pending_test"), null);
  assert.equal(normalizeRazorpayPaymentId("pay_FakeTest01"), "pay_FakeTest01");
});