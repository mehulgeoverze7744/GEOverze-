/**
 * Short-lived browser storage for Razorpay subscription checkout verification.
 * Used when the client navigates to payment-result before verify completes
 * or when verify is deferred until capture — never stores secrets server-side.
 */

import type { NormalizedRazorpayCheckoutResponse } from "./razorpayCheckoutResponse";

const KEY_PREFIX = "gvrze_rzp_sub_verify:";
const MAX_AGE_MS = 30 * 60 * 1000;

export type PendingRazorpaySubscriptionVerify = {
  subscription_id: string;
  rzp_payment_id: string;
  rzp_signature: string;
  rzp_subscription_id?: string;
  rzp_order_id?: string;
  upgrade_payment_id?: string;
  saved_at: number;
};

function storageKey(internalSubscriptionId: string): string {
  return `${KEY_PREFIX}${internalSubscriptionId}`;
}

export function savePendingRazorpaySubscriptionVerify(
  internalSubscriptionId: string,
  input: {
    checkout: NormalizedRazorpayCheckoutResponse;
    rzp_subscription_id?: string;
    rzp_order_id?: string;
    upgrade_payment_id?: string;
  },
): void {
  if (typeof sessionStorage === "undefined") return;
  const { checkout } = input;
  if (!checkout.paymentId || !checkout.signature) return;
  const payload: PendingRazorpaySubscriptionVerify = {
    subscription_id: internalSubscriptionId,
    rzp_payment_id: checkout.paymentId,
    rzp_signature: checkout.signature,
    saved_at: Date.now(),
    ...(input.rzp_subscription_id || checkout.subscriptionId
      ? { rzp_subscription_id: input.rzp_subscription_id || checkout.subscriptionId }
      : {}),
    ...(input.rzp_order_id || checkout.orderId
      ? { rzp_order_id: input.rzp_order_id || checkout.orderId }
      : {}),
    ...(input.upgrade_payment_id ? { upgrade_payment_id: input.upgrade_payment_id } : {}),
  };
  try {
    sessionStorage.setItem(storageKey(internalSubscriptionId), JSON.stringify(payload));
  } catch {
    // Private browsing / quota — payment-result can still reconcile server-side.
  }
}

export function readPendingRazorpaySubscriptionVerify(
  internalSubscriptionId: string,
): PendingRazorpaySubscriptionVerify | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(storageKey(internalSubscriptionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingRazorpaySubscriptionVerify;
    if (!parsed?.rzp_payment_id || !parsed?.rzp_signature) return null;
    if (Date.now() - (parsed.saved_at ?? 0) > MAX_AGE_MS) {
      sessionStorage.removeItem(storageKey(internalSubscriptionId));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingRazorpaySubscriptionVerify(internalSubscriptionId: string): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(storageKey(internalSubscriptionId));
  } catch {
    // ignore
  }
}