import type { BillingPaymentStatus } from "../data/fetchMyBilling";

/** Internal placeholder written at checkout start — not a Razorpay payment id. */
export function isInternalRazorpayPendingPlaceholder(id: string | null | undefined): boolean {
  return typeof id === "string" && id.startsWith("rzp_pending_");
}

export function isInternalUpgradePaymentPlaceholder(id: string | null | undefined): boolean {
  return typeof id === "string" && id.startsWith("rzp_upg_pay_");
}

export function normalizeRazorpayPaymentId(id: string | null | undefined): string | null {
  const trimmed = id?.trim() ?? "";
  if (!trimmed.startsWith("pay_")) return null;
  return trimmed;
}

/** Human payment reference for billing history (never shows rzp_pending_*). */
export function formatBillingPaymentReference(
  providerPaymentId: string | null | undefined,
  providerInvoiceId: string | null | undefined,
  paymentStatus?: BillingPaymentStatus,
): string {
  const invoice = providerInvoiceId?.trim() ?? "";
  if (invoice.length > 0) return invoice;
  const payment = normalizeRazorpayPaymentId(providerPaymentId);
  if (payment) return payment;
  if (paymentStatus === "cancelled") {
    return "Checkout cancelled — no charge";
  }
  if (paymentStatus === "failed") {
    return "Payment not completed";
  }
  if (paymentStatus === "paid") {
    return "Payment recorded";
  }
  if (
    isInternalRazorpayPendingPlaceholder(providerPaymentId) ||
    isInternalUpgradePaymentPlaceholder(providerPaymentId)
  ) {
    return "Awaiting payment confirmation";
  }
  if (paymentStatus === "pending") {
    return "Awaiting payment confirmation";
  }
  return "No gateway payment reference";
}

export function formatBillingStatusLabel(status: BillingPaymentStatus): string {
  switch (status) {
    case "paid":
      return "PAID";
    case "pending":
      return "PENDING";
    case "failed":
      return "FAILED";
    case "cancelled":
      return "CANCELLED";
    case "refunded":
      return "REFUNDED";
    default:
      return status.toUpperCase();
  }
}