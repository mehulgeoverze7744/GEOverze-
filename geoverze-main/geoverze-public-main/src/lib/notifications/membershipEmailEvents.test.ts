import assert from "node:assert/strict";
import test from "node:test";

import {
  canRetryMembershipEmail,
  classifyMembershipEmailEvent,
  membershipEmailIdempotencyKey,
  membershipEmailSourceId,
  type MembershipEmailClassifyInput,
} from "./membershipEmailEvents.ts";

function event(partial: Partial<MembershipEmailClassifyInput>): MembershipEmailClassifyInput {
  return {
    providerEvent: "subscription.activated",
    planTier: "basic",
    subscriptionStatus: "active",
    subscriptionId: "sub-basic",
    ...partial,
  };
}

test("successful Basic monthly purchase sends one activation", () => {
  const decision = classifyMembershipEmailEvent(
    event({ planTier: "basic", providerEvent: "subscription.activated", providerPaymentId: "pay_basic" }),
  );
  assert.equal(decision.action, "send");
  if (decision.action === "send") {
    assert.equal(decision.kind, "membership_activation");
    assert.equal(decision.sourceId, "sub-basic");
  }
});

test("successful Pro monthly purchase sends one activation", () => {
  const decision = classifyMembershipEmailEvent(
    event({ planTier: "pro", providerPaymentId: "pay_pro" }),
  );
  assert.equal(decision.action, "send");
  if (decision.action === "send") assert.equal(decision.kind, "membership_activation");
});

test("annual membership purchase still activates once", () => {
  const first = classifyMembershipEmailEvent(
    event({
      planTier: "pro",
      providerEvent: "subscription.charged",
      providerPaymentId: "pay_year",
    }),
  );
  const duplicate = classifyMembershipEmailEvent(
    event({
      planTier: "pro",
      providerEvent: "subscription.activated",
      providerPaymentId: "pay_year",
      activationNotice: { paymentId: "pay_year" },
    }),
  );
  assert.equal(first.action, "send");
  if (first.action === "send") assert.equal(first.kind, "membership_activation");
  assert.equal(duplicate.action, "skip");
  if (duplicate.action === "skip") assert.equal(duplicate.reason, "activation_already_sent");
});

test("upgrade from Basic to Pro sends upgrade and not a second activation", () => {
  const upgrade = classifyMembershipEmailEvent(
    event({
      planTier: "pro",
      checkout: "membership_upgrade",
      providerEvent: "membership.upgrade",
      providerPaymentId: "pay_upg",
      activationNotice: { paymentId: "pay_basic" },
    }),
  );
  assert.equal(upgrade.action, "send");
  if (upgrade.action === "send") {
    assert.equal(upgrade.kind, "membership_upgrade");
    assert.equal(upgrade.sourceId, "upgrade:pay_upg");
  }

  const afterUpgrade = classifyMembershipEmailEvent(
    event({
      planTier: "pro",
      providerEvent: "subscription.activated",
      upgradeNoticeExists: true,
    }),
  );
  assert.equal(afterUpgrade.action, "skip");
  if (afterUpgrade.action === "skip") {
    assert.equal(afterUpgrade.reason, "upgrade_replaces_activation");
  }
});

test("successful renewal sends one payment confirmation per charge", () => {
  const renewal = classifyMembershipEmailEvent(
    event({
      providerEvent: "subscription.charged",
      providerPaymentId: "pay_renew_2",
      activationNotice: { paymentId: "pay_first" },
    }),
  );
  assert.equal(renewal.action, "send");
  if (renewal.action === "send") {
    assert.equal(renewal.kind, "membership_renewal");
    assert.equal(renewal.sourceId, "renewal:pay_renew_2");
  }
});

test("pending subscription never receives a paid success confirmation", () => {
  const decision = classifyMembershipEmailEvent(
    event({
      providerEvent: "subscription.activated",
      subscriptionStatus: "pending",
      providerPaymentId: "pay_pending",
    }),
  );
  assert.equal(decision.action, "skip");
  if (decision.action === "skip") {
    assert.equal(decision.reason, "subscription_not_paid_active");
  }
});

test("failed payment never sends a success confirmation", () => {
  const failed = classifyMembershipEmailEvent(
    event({
      providerEvent: "payment.failed",
      providerPaymentId: "pay_fail",
      subscriptionStatus: "pending",
    }),
  );
  assert.equal(failed.action, "send");
  if (failed.action === "send") {
    assert.equal(failed.kind, "membership_payment_failed");
    assert.notEqual(failed.kind, "membership_activation");
  }
});

test("repeated webhook delivery is idempotent on the same source id", () => {
  const first = classifyMembershipEmailEvent(event({ providerPaymentId: "pay_1" }));
  const second = classifyMembershipEmailEvent(
    event({
      providerEvent: "payment.captured",
      providerPaymentId: "pay_1",
      activationNotice: { paymentId: "pay_1" },
    }),
  );
  assert.equal(first.action, "send");
  if (first.action === "send") {
    assert.equal(membershipEmailSourceId(first.kind, { subscriptionId: "sub-basic" }), "sub-basic");
  }
  assert.equal(second.action, "skip");
});

test("webhook arriving out of order after cancel does not send success mail", () => {
  const decision = classifyMembershipEmailEvent(
    event({
      providerEvent: "subscription.charged",
      subscriptionStatus: "cancelled",
      providerPaymentId: "pay_late",
    }),
  );
  assert.equal(decision.action, "skip");
  if (decision.action === "skip") assert.equal(decision.reason, "out_of_order_after_cancel");
});

test("Resend temporary failure is retryable until the attempt budget", () => {
  assert.equal(
    canRetryMembershipEmail({ status: "failed", attemptCount: 1, maxAttempts: 5 }),
    true,
  );
  assert.equal(
    canRetryMembershipEmail({ status: "failed", attemptCount: 5, maxAttempts: 5 }),
    false,
  );
});

test("email retry does not resend a successful delivery", () => {
  assert.equal(
    canRetryMembershipEmail({ status: "sent", attemptCount: 0, maxAttempts: 5 }),
    false,
  );
  assert.equal(
    canRetryMembershipEmail({ status: "delivered", attemptCount: 1, maxAttempts: 5 }),
    false,
  );
});

test("cancellation confirmation is one email per subscription", () => {
  const first = classifyMembershipEmailEvent(
    event({ providerEvent: "subscription.cancelled", subscriptionStatus: "cancelled" }),
  );
  const second = classifyMembershipEmailEvent(
    event({
      providerEvent: "mock.schedule_cancel",
      subscriptionStatus: "active",
      cancellationNoticeExists: true,
    }),
  );
  assert.equal(first.action, "send");
  if (first.action === "send") assert.equal(first.kind, "membership_cancelled");
  assert.equal(second.action, "skip");
});

test("free Explorer membership never receives a paid confirmation", () => {
  for (const providerEvent of [
    "subscription.activated",
    "subscription.charged",
    "payment.captured",
    "membership.upgrade",
  ]) {
    const decision = classifyMembershipEmailEvent(
      event({ planTier: "explorer", providerEvent, subscriptionStatus: "active" }),
    );
    assert.equal(decision.action, "skip");
    if (decision.action === "skip") assert.equal(decision.reason, "explorer_or_unpaid_plan");
  }
});

test("Resend idempotency keys are deterministic per business event", () => {
  assert.equal(
    membershipEmailIdempotencyKey("membership_activation", "sub-basic"),
    "gvrze:membership_activation:sub-basic:email",
  );
  assert.notEqual(
    membershipEmailSourceId("membership_activation", {
      subscriptionId: "sub-basic",
      providerPaymentId: "pay_1",
    }),
    membershipEmailSourceId("membership_renewal", {
      subscriptionId: "sub-basic",
      providerPaymentId: "pay_1",
    }),
  );
});
