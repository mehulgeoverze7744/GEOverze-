import type { RazorpayPayment } from "./razorpayServer";

/** Razorpay `created_at` is Unix seconds; use as capture anchor when status is captured. */
export function razorpayPaymentCaptureAnchorIso(payment: RazorpayPayment): string | null {
  const raw = (payment as RazorpayPayment & { created_at?: number }).created_at;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return null;
  const ms = raw < 1_000_000_000_000 ? raw * 1000 : raw;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}