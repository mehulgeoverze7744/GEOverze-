/**
 * Pure membership email classification — no I/O, no secrets.
 * Webhooks and verify endpoints decide *whether* to send after the provider
 * payment has already been verified and the subscription row updated.
 */

export const MEMBERSHIP_EMAIL_KINDS = [
  "membership_activation",
  "membership_renewal",
  "membership_upgrade",
  "membership_payment_failed",
  "membership_cancelled",
] as const;

export type MembershipEmailKind = (typeof MEMBERSHIP_EMAIL_KINDS)[number];

export const PAID_MEMBERSHIP_TIERS = new Set(["basic", "pro", "advance"]);

const SUCCESS_EVENTS = new Set([
  "subscription.activated",
  "subscription.charged",
  "payment.captured",
  "order.paid",
  "membership.upgrade",
  "mock.success",
  "mock.upgrade",
]);

const FAILURE_EVENTS = new Set([
  "payment.failed",
  "subscription.halted",
  "mock.failed",
]);

const CANCEL_EVENTS = new Set([
  "subscription.cancelled",
  "subscription.completed",
  "mock.cancelled",
  "mock.schedule_cancel",
]);

const TERMINAL_BLOCKING_STATUSES = new Set(["cancelled", "expired"]);

/** Paid success confirmations require an activated subscription row. */
const PAID_SUCCESS_SUBSCRIPTION_STATUSES = new Set(["active", "trialing", "past_due"]);

export const MEMBERSHIP_SUCCESS_EMAIL_KINDS = new Set<MembershipEmailKind>([
  "membership_activation",
  "membership_renewal",
  "membership_upgrade",
]);

export function isPaidMembershipTier(tier: string | null | undefined): boolean {
  return PAID_MEMBERSHIP_TIERS.has(String(tier ?? "").trim().toLowerCase());
}

export function isMembershipEmailKind(value: string): value is MembershipEmailKind {
  return (MEMBERSHIP_EMAIL_KINDS as readonly string[]).includes(value);
}

export function membershipEmailIdempotencyKey(
  kind: MembershipEmailKind,
  sourceId: string,
): string {
  return `gvrze:${kind}:${sourceId}:email`;
}

export function membershipEmailSourceId(
  kind: MembershipEmailKind,
  input: { subscriptionId: string; providerPaymentId?: string | null },
): string {
  const payment = input.providerPaymentId?.trim() || null;
  switch (kind) {
    case "membership_activation":
      return input.subscriptionId;
    case "membership_renewal":
      return `renewal:${payment ?? input.subscriptionId}`;
    case "membership_upgrade":
      return `upgrade:${payment ?? input.subscriptionId}`;
    case "membership_payment_failed":
      return `fail:${payment ?? input.subscriptionId}`;
    case "membership_cancelled":
      return `cancel:${input.subscriptionId}`;
  }
}

export type MembershipEmailClassifyInput = {
  providerEvent: string;
  planTier: string;
  subscriptionStatus: string;
  subscriptionId: string;
  checkout?: string | null;
  providerPaymentId?: string | null;
  /** Prior activation notice for this subscription, if any. */
  activationNotice?: { paymentId: string | null } | null;
  upgradeNoticeExists?: boolean;
  cancellationNoticeExists?: boolean;
};

export type MembershipEmailDecision =
  | { action: "skip"; reason: string }
  | { action: "send"; kind: MembershipEmailKind; sourceId: string };

function isUpgradeCheckout(input: MembershipEmailClassifyInput): boolean {
  return (
    input.checkout === "membership_upgrade" ||
    input.providerEvent === "membership.upgrade" ||
    input.providerEvent === "mock.upgrade"
  );
}

/**
 * One email per verified business event. Never send a paid confirmation for
 * Explorer, unverified amounts, or a failed charge.
 */
export function classifyMembershipEmailEvent(
  input: MembershipEmailClassifyInput,
): MembershipEmailDecision {
  const event = input.providerEvent.trim();
  const status = input.subscriptionStatus.trim().toLowerCase();
  const paymentId = input.providerPaymentId?.trim() || null;

  if (!input.subscriptionId) {
    return { action: "skip", reason: "missing_subscription" };
  }

  if (!isPaidMembershipTier(input.planTier)) {
    return { action: "skip", reason: "explorer_or_unpaid_plan" };
  }

  if (FAILURE_EVENTS.has(event)) {
    return {
      action: "send",
      kind: "membership_payment_failed",
      sourceId: membershipEmailSourceId("membership_payment_failed", {
        subscriptionId: input.subscriptionId,
        providerPaymentId: paymentId,
      }),
    };
  }

  if (CANCEL_EVENTS.has(event)) {
    if (input.cancellationNoticeExists) {
      return { action: "skip", reason: "cancellation_already_sent" };
    }
    return {
      action: "send",
      kind: "membership_cancelled",
      sourceId: membershipEmailSourceId("membership_cancelled", {
        subscriptionId: input.subscriptionId,
      }),
    };
  }

  if (!SUCCESS_EVENTS.has(event)) {
    return { action: "skip", reason: "ignored_event" };
  }

  if (TERMINAL_BLOCKING_STATUSES.has(status)) {
    return { action: "skip", reason: "out_of_order_after_cancel" };
  }

  if (!PAID_SUCCESS_SUBSCRIPTION_STATUSES.has(status)) {
    return { action: "skip", reason: "subscription_not_paid_active" };
  }

  if (isUpgradeCheckout(input)) {
    if (input.upgradeNoticeExists) {
      return { action: "skip", reason: "upgrade_already_sent" };
    }
    return {
      action: "send",
      kind: "membership_upgrade",
      sourceId: membershipEmailSourceId("membership_upgrade", {
        subscriptionId: input.subscriptionId,
        providerPaymentId: paymentId,
      }),
    };
  }

  if (input.upgradeNoticeExists) {
    return { action: "skip", reason: "upgrade_replaces_activation" };
  }

  const activation = input.activationNotice;
  if (!activation) {
    return {
      action: "send",
      kind: "membership_activation",
      sourceId: membershipEmailSourceId("membership_activation", {
        subscriptionId: input.subscriptionId,
      }),
    };
  }

  // First charge often arrives as both subscription.activated and
  // payment.captured / subscription.charged. Do not send a renewal for the
  // same payment that activated the membership.
  if (!paymentId || !activation.paymentId || paymentId === activation.paymentId) {
    return { action: "skip", reason: "activation_already_sent" };
  }

  return {
    action: "send",
    kind: "membership_renewal",
    sourceId: membershipEmailSourceId("membership_renewal", {
      subscriptionId: input.subscriptionId,
      providerPaymentId: paymentId,
    }),
  };
}

export function canRetryMembershipEmail(row: {
  status: string;
  attemptCount: number;
  maxAttempts: number;
}): boolean {
  if (row.status !== "failed") return false;
  return row.attemptCount < row.maxAttempts;
}

export function membershipEmailStatusLabel(status: string): string {
  switch (status) {
    case "pending":
    case "sent":
    case "delivered":
    case "failed":
    case "bounced":
    case "skipped":
      return status;
    default:
      return status;
  }
}
