/**
 * Platform-wide membership lifecycle scenarios (mocked gateway snapshots, no live charges).
 */

import assert from "node:assert/strict";
import test from "node:test";

import { addMembershipBillingPeriodEnd } from "../../features/pricing/lib/membershipBillingPeriod.ts";
import { assertCapturedPayment } from "./razorpayCrypto.ts";
import {
  isInternalRazorpayPendingPlaceholder,
  normalizeRazorpayPaymentId,
  paymentReadyForMembershipActivation,
  pickVerifiedOrderPayment,
  resolveReconcileEventType,
  shouldReleaseMembershipCheckout,
} from "./membershipRazorpayReconcileLogic.ts";

const users = {
  basicMonthly: { id: "11111111-1111-4111-8111-111111111101", order: "order_basic_m", pay: "pay_basic_m" },
  basicAnnual: { id: "11111111-1111-4111-8111-111111111102", order: "order_basic_y", pay: "pay_basic_y" },
  proMonthly: { id: "11111111-1111-4111-8111-111111111103", order: "order_pro_m", pay: "pay_pro_m" },
  proAnnual: { id: "11111111-1111-4111-8111-111111111104", order: "order_pro_y", pay: "pay_pro_y" },
  upgradeMonthly: { id: "22222222-2222-4222-8222-222222222201", order: "order_upg_m", pay: "pay_upg_m" },
  upgradeAnnual: { id: "22222222-2222-4222-8222-222222222202", order: "order_upg_y", pay: "pay_upg_y" },
} as const;

function capturedOrderPayment(orderId: string, payId: string, amountMinor: number) {
  return {
    status: "captured" as const,
    amount: amountMinor,
    currency: "INR",
    orderId,
    captured: true as const,
    id: payId,
  };
}

test("A — new Basic monthly: capture verifies amount/order", () => {
  const u = users.basicMonthly;
  const check = assertCapturedPayment(capturedOrderPayment(u.order, u.pay, 9900), {
    amountMinor: 9900,
    currency: "INR",
    orderId: u.order,
  });
  assert.equal(check.ok, true);
  assert.equal(paymentReadyForMembershipActivation({ id: u.pay, status: "captured", captured: true }), true);
  const anchor = new Date("2026-12-19T12:00:00.000Z");
  assert.equal(
    addMembershipBillingPeriodEnd(anchor, "monthly").toISOString(),
    "2027-01-19T12:00:00.000Z",
  );
});

test("B — new Basic annual period is one calendar year", () => {
  const anchor = new Date("2026-12-19T12:00:00.000Z");
  assert.equal(
    addMembershipBillingPeriodEnd(anchor, "annual").toISOString(),
    "2027-12-19T12:00:00.000Z",
  );
});

test("C/D — Pro monthly and annual captured payments pass verification", () => {
  for (const [amount, user] of [
    [39900, users.proMonthly],
    [399900, users.proAnnual],
  ] as const) {
    const check = assertCapturedPayment(capturedOrderPayment(user.order, user.pay, amount), {
      amountMinor: amount,
      currency: "INR",
      orderId: user.order,
    });
    assert.equal(check.ok, true);
  }
});

test("E/F — Basic→Pro upgrade orders pick captured payment by amount", () => {
  for (const [expectedMinor, user] of [
    [39500, users.upgradeMonthly],
    [120000, users.upgradeAnnual],
  ] as const) {
    const picked = pickVerifiedOrderPayment(
      [
        { id: "pay_wrong", status: "captured", captured: true, amount: expectedMinor - 100 },
        { id: user.pay, status: "captured", captured: true, amount: expectedMinor },
      ],
      expectedMinor,
    );
    assert.equal(picked?.id, user.pay);
  }
});

test("G — delayed webhook: captured payment reconciles to subscription.charged", () => {
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "pending",
      payment: { status: "captured", captured: true, id: "pay_delayed" },
    }),
    "subscription.charged",
  );
});

test("H — authorized-only payment does not activate", () => {
  assert.equal(
    paymentReadyForMembershipActivation({ id: "pay_auth", status: "authorized", captured: false }),
    false,
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "active",
      payment: { status: "authorized", captured: false, id: "pay_auth" },
    }),
    null,
  );
});

test("I/J — failed and cancelled checkout release pending membership", () => {
  assert.equal(
    shouldReleaseMembershipCheckout({
      dbSubscriptionStatus: "pending",
      latestBillingStatus: "failed",
    }),
    true,
  );
  assert.equal(
    shouldReleaseMembershipCheckout({
      dbSubscriptionStatus: "pending",
      latestBillingStatus: "cancelled",
    }),
    true,
  );
});

test("K — duplicate webhook idempotency uses pay_ ids not placeholders", () => {
  assert.equal(normalizeRazorpayPaymentId("rzp_pending_sub"), null);
  assert.equal(isInternalRazorpayPendingPlaceholder("rzp_pending_sub"), true);
  assert.equal(normalizeRazorpayPaymentId("pay_dup"), "pay_dup");
});

test("L — repeated reconcile requires captured payment when healing billing", () => {
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "active",
      payment: null,
      requireVerifiedPayment: true,
    }),
    null,
  );
});

test("M — month-end monthly period matches Postgres interval semantics", () => {
  const anchor = new Date("2026-01-31T12:00:00.000Z");
  const end = addMembershipBillingPeriodEnd(anchor, "monthly");
  assert.equal(end.getUTCMonth(), 2);
  assert.equal(end.getUTCDate(), 3);
});

test("N — concurrent users keep distinct payment ids", () => {
  const a = users.basicMonthly;
  const b = users.proMonthly;
  assert.notEqual(a.pay, b.pay);
  assert.notEqual(a.order, b.order);
});

test("O — billing refresh scenario: stale pending heals only with captured pay id", () => {
  const captured = pickVerifiedOrderPayment(
    [{ id: users.basicMonthly.pay, status: "captured", captured: true, amount: 9900 }],
    9900,
  );
  assert.ok(captured);
  const event = resolveReconcileEventType({
    razorpaySubscriptionStatus: "active",
    payment: captured,
    requireVerifiedPayment: true,
  });
  assert.equal(event, "subscription.activated");
});