/** Pure Razorpay ↔ membership reconcile decisions (unit-testable). */

export type ReconcilePaymentSnapshot = {
  status?: string;
  captured?: boolean;
};

const RAZORPAY_SUB_ACTIVE = new Set(["active", "completed"]);

function paymentCaptured(payment: ReconcilePaymentSnapshot | null): boolean {
  if (!payment) return false;
  return payment.status === "captured" || payment.captured === true;
}

/** Map Razorpay subscription + optional payment into an apply_razorpay_subscription_event type. */
export function resolveReconcileEventType(input: {
  razorpaySubscriptionStatus: string;
  payment: ReconcilePaymentSnapshot | null;
}): "subscription.activated" | "subscription.charged" | null {
  const status = input.razorpaySubscriptionStatus.trim().toLowerCase();
  if (RAZORPAY_SUB_ACTIVE.has(status) && paymentCaptured(input.payment)) {
    return status === "active" ? "subscription.activated" : "subscription.charged";
  }
  if (status === "active" && !input.payment) {
    return "subscription.activated";
  }
  if (paymentCaptured(input.payment)) {
    return "subscription.charged";
  }
  return null;
}