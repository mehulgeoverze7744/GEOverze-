/** Pure Razorpay ↔ membership reconcile decisions (unit-testable). */

export type ReconcilePaymentSnapshot = {
  id?: string;
  status?: string;
  captured?: boolean;
  amount?: number;
};

const RAZORPAY_SUB_ACTIVE = new Set(["active", "completed"]);
const RAZORPAY_SUB_RELEASE_CHECKOUT = new Set(["halted", "cancelled", "expired", "completed"]);
const TERMINAL_BILLING_STATUSES = new Set(["failed", "cancelled", "refunded"]);

export function isInternalRazorpayPendingPlaceholder(id: string | null | undefined): boolean {
  return typeof id === "string" && id.startsWith("rzp_pending_");
}

export function normalizeRazorpayPaymentId(id: string | null | undefined): string | null {
  const trimmed = id?.trim() ?? "";
  if (!trimmed.startsWith("pay_")) return null;
  return trimmed;
}

export function paymentSnapshot(
  payment: ReconcilePaymentSnapshot | null | undefined,
): ReconcilePaymentSnapshot | null {
  if (!payment) return null;
  return {
    id: payment.id,
    status: payment.status,
    captured: payment.captured,
    amount: payment.amount,
  };
}

function paymentCaptured(payment: ReconcilePaymentSnapshot | null): boolean {
  if (!payment) return false;
  return payment.status === "captured" || payment.captured === true;
}

/** Razorpay subscription checkout: signature-verified authorized or captured payments. */
export function paymentReadyForMembershipActivation(
  payment: ReconcilePaymentSnapshot | null,
): boolean {
  if (!payment) return false;
  if (paymentCaptured(payment)) return true;
  if (!payment.id) return false;
  const status = (payment.status ?? "").trim().toLowerCase();
  return status === "authorized";
}

/** Choose a captured Razorpay payment for an order checkout (amount must match when possible). */
export function pickVerifiedOrderPayment(
  payments: ReconcilePaymentSnapshot[],
  expectedAmountMinor: number,
): ReconcilePaymentSnapshot | null {
  const captured = payments.filter((p) => paymentCaptured(p));
  if (captured.length === 0) return null;
  const exact = captured.find((p) => typeof p.amount === "number" && p.amount === expectedAmountMinor);
  return exact ?? captured[0] ?? null;
}

/** Map Razorpay subscription + optional payment into an apply_razorpay_subscription_event type. */
export function resolveReconcileEventType(input: {
  razorpaySubscriptionStatus: string;
  payment: ReconcilePaymentSnapshot | null;
  /**
   * When healing billing for an already-active membership, require a verified payment
   * from Razorpay — do not mark billing succeeded without a gateway payment id.
   */
  requireVerifiedPayment?: boolean;
}): "subscription.activated" | "subscription.charged" | null {
  const status = input.razorpaySubscriptionStatus.trim().toLowerCase();
  const paymentOk = paymentReadyForMembershipActivation(input.payment);
  const requirePayment = input.requireVerifiedPayment === true;

  if (RAZORPAY_SUB_ACTIVE.has(status)) {
    if (paymentOk) {
      return status === "active" ? "subscription.activated" : "subscription.charged";
    }
    if (requirePayment) return null;
    // Razorpay reports an active subscription — trust API status when reconcile has no payment row yet.
    if (status === "active" && !input.payment) {
      return "subscription.activated";
    }
    return null;
  }

  if (paymentCaptured(input.payment)) {
    return "subscription.charged";
  }
  return null;
}

/** Pending memberships with terminal billing or gateway failure must not block checkout. */
export function shouldReleaseMembershipCheckout(input: {
  dbSubscriptionStatus: string;
  latestBillingStatus?: string | null;
  razorpaySubscriptionStatus?: string | null;
  razorpayPaymentStatus?: string | null;
}): boolean {
  const subStatus = input.dbSubscriptionStatus.trim().toLowerCase();
  const isPendingDb = subStatus === "pending" || subStatus === "incomplete";
  if (!isPendingDb) return false;

  const bill = (input.latestBillingStatus ?? "").trim().toLowerCase();
  if (TERMINAL_BILLING_STATUSES.has(bill)) return true;

  const pay = (input.razorpayPaymentStatus ?? "").trim().toLowerCase();
  if (pay === "failed") return true;

  const rzpSub = (input.razorpaySubscriptionStatus ?? "").trim().toLowerCase();
  if (RAZORPAY_SUB_RELEASE_CHECKOUT.has(rzpSub)) return true;

  return false;
}