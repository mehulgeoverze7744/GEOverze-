import type { BillingPaymentStatus } from "../data/fetchMyBilling";

/** Internal placeholder written at checkout start — not a Razorpay payment id. */
export function isInternalRazorpayPendingPlaceholder(id: string | null | undefined): boolean {
  return typeof id === "string" && id.startsWith("rzp_pending_");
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
): string {
  const invoice = providerInvoiceId?.trim() ?? "";
  if (invoice.length > 0) return invoice;
  const payment = normalizeRazorpayPaymentId(providerPaymentId);
  if (payment) return payment;
  if (isInternalRazorpayPendingPlaceholder(providerPaymentId)) {
    return "Awaiting payment confirmation";
  }
  return "Awaiting payment confirmation";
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