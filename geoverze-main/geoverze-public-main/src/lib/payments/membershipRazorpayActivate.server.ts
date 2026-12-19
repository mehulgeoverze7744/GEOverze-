/**
 * Server-side membership activation from Razorpay API truth (no redirect signature).
 * Used when payment-result polling or reconcile has a pay_ id but DB is still pending.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import { assertCapturedPayment } from "./razorpayCrypto";
import { razorpayPaymentCaptureAnchorIso } from "./razorpayCaptureTime";
import { fetchRazorpayPayment } from "./razorpayServer";
import {
  normalizeRazorpayPaymentId,
  paymentReadyForMembershipActivation,
  paymentSnapshot,
} from "./membershipRazorpayReconcileLogic";
export type MembershipActivateOutcome =
  | "activated"
  | "unchanged"
  | "unavailable"
  | "authorized_pending"
  | "gateway_unavailable"
  | "payment_not_captured"
  | "confirm_failed";

export async function resolveSubscriptionIdFromRazorpayPayment(
  userClient: SupabaseClient,
  paymentId: string | null | undefined,
): Promise<string | null> {
  const payId = normalizeRazorpayPaymentId(paymentId);
  if (!payId) return null;

  const { data: billing } = await userClient
    .from("billing_payments")
    .select("subscription_id")
    .eq("provider_payment_id", payId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (billing?.subscription_id) return billing.subscription_id as string;

  try {
    const payment = await fetchRazorpayPayment(payId);
    const orderId = payment.order_id ?? "";
    if (!orderId.startsWith("order_")) return null;
    const { data: sub } = await userClient
      .from("user_subscriptions")
      .select("id")
      .eq("provider_subscription_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return sub?.id ?? null;
  } catch {
    return null;
  }
}

/** Verify captured payment against checkout row and call confirm_razorpay_subscription (idempotent). */
export async function confirmMembershipFromRazorpayApiPayment(input: {
  userClient: SupabaseClient;
  subscriptionId: string;
  providerPaymentId: string;
}): Promise<MembershipActivateOutcome> {
  const payId = normalizeRazorpayPaymentId(input.providerPaymentId);
  if (!payId) return "unchanged";

  const { data: sub, error: subError } = await input.userClient
    .from("user_subscriptions")
    .select(
      "id, status, plan_tier, provider_subscription_id, provider_name",
    )
    .eq("id", input.subscriptionId)
    .maybeSingle();
  if (subError || !sub || sub.provider_name !== "razorpay") return "unavailable";
  if (sub.status === "active" || sub.status === "trialing") return "activated";

  const { data: billing } = await input.userClient
    .from("billing_payments")
    .select("charge_amount_minor, charge_currency, status")
    .eq("subscription_id", input.subscriptionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const expectedMinor = Number(billing?.charge_amount_minor ?? 0);
  if (expectedMinor <= 0) return "unchanged";

  let payment;
  try {
    payment = await fetchRazorpayPayment(payId);
  } catch {
    return "gateway_unavailable";
  }

  const providerId = sub.provider_subscription_id ?? "";
  const orderId = payment.order_id ?? "";

  if (providerId.startsWith("order_")) {
    const check = assertCapturedPayment(
      {
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        orderId: payment.order_id ?? null,
        captured: payment.captured,
      },
      {
        amountMinor: expectedMinor,
        currency: (billing?.charge_currency as string) ?? "INR",
        orderId: providerId,
      },
    );
    if (!check.ok) return "payment_not_captured";
  } else if (providerId.startsWith("sub_")) {
    if (!paymentReadyForMembershipActivation(paymentSnapshot(payment))) {
      return "authorized_pending";
    }
  } else if (orderId.startsWith("order_")) {
    const check = assertCapturedPayment(
      {
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        orderId: payment.order_id ?? null,
        captured: payment.captured,
      },
      { amountMinor: expectedMinor, currency: (billing?.charge_currency as string) ?? "INR", orderId },
    );
    if (!check.ok) return "payment_not_captured";
  } else {
    return "unchanged";
  }

  const providerRef = providerId.startsWith("order_") || providerId.startsWith("sub_")
    ? providerId
    : orderId.startsWith("order_")
      ? orderId
      : providerId;

  const captureAt = razorpayPaymentCaptureAnchorIso(payment);
  const { data: confirmResult, error: confirmError } = await input.userClient.rpc(
    "confirm_razorpay_subscription",
    {
      p_subscription_id: input.subscriptionId,
      p_provider_payment_id: payId,
      p_provider_subscription_id: providerRef,
      p_capture_at: captureAt,
    },
  );
  if (confirmError) {
    console.warn("[membership-activate] confirm failed:", confirmError.message);
    return "confirm_failed";
  }
  const row = (confirmResult ?? {}) as { success?: boolean };
  if (row.success !== true) return "confirm_failed";

  const { data: refreshed } = await input.userClient
    .from("user_subscriptions")
    .select("status")
    .eq("id", input.subscriptionId)
    .maybeSingle();
  if (refreshed?.status === "active" || refreshed?.status === "trialing") {
    return "activated";
  }
  return "unchanged";
}