/**
 * Reconcile pending GVRZE memberships against Razorpay when webhooks or verify lag.
 * Uses service role only after the caller proves row ownership via the user client.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { scheduleMembershipEmailFromVerifiedEvent } from "@/lib/notifications/membershipEmails.server";

import { resolveReconcileEventType } from "./membershipRazorpayReconcileLogic";
import {
  fetchRazorpayOrder,
  fetchRazorpayPayment,
  fetchRazorpaySubscription,
  type RazorpayPayment,
} from "./razorpayServer";

function serviceClient(): SupabaseClient | null {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) return null;
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

const PENDING_DB_STATUSES = new Set(["pending", "incomplete", "past_due"]);

export type ReconcileMembershipOutcome = "activated" | "authorized_pending" | "unchanged" | "unavailable";

/**
 * When the user's row is still pending, pull Razorpay truth and apply the canonical webhook RPC.
 */
export async function reconcileMembershipFromRazorpay(input: {
  userClient: SupabaseClient;
  subscriptionId: string;
  providerPaymentId?: string | null;
}): Promise<ReconcileMembershipOutcome> {
  const { data: sub, error: subError } = await input.userClient
    .from("user_subscriptions")
    .select("id, status, provider_subscription_id, provider_name")
    .eq("id", input.subscriptionId)
    .maybeSingle();
  if (subError || !sub) return "unavailable";
  if (sub.provider_name !== "razorpay") return "unchanged";
  if (!PENDING_DB_STATUSES.has(sub.status)) return "unchanged";

  const providerId = sub.provider_subscription_id ?? "";
  if (!providerId.startsWith("sub_") && !providerId.startsWith("order_")) {
    return "unchanged";
  }

  const service = serviceClient();
  if (!service) return "unavailable";

  let razorpaySubStatus = "";
  if (providerId.startsWith("sub_")) {
    try {
      const rzpSub = await fetchRazorpaySubscription(providerId);
      razorpaySubStatus = rzpSub.status ?? "";
    } catch {
      return "unchanged";
    }
  } else if (providerId.startsWith("order_")) {
    try {
      const rzpOrder = await fetchRazorpayOrder(providerId);
      if (rzpOrder.status === "paid") {
        razorpaySubStatus = "active";
      }
    } catch {
      return "unchanged";
    }
  }

  let payment: RazorpayPayment | null = null;
  const paymentId = input.providerPaymentId?.trim() ?? "";
  if (paymentId.startsWith("pay_")) {
    try {
      payment = await fetchRazorpayPayment(paymentId);
    } catch {
      payment = null;
    }
  }

  const eventType = resolveReconcileEventType({
    razorpaySubscriptionStatus: razorpaySubStatus,
    payment,
  });

  if (!eventType) {
    if (razorpaySubStatus === "authenticated" || payment?.status === "authorized") {
      if (paymentId.startsWith("pay_")) {
        await service
          .from("billing_payments")
          .update({ provider_payment_id: paymentId })
          .eq("subscription_id", input.subscriptionId)
          .eq("status", "pending");
      }
      return "authorized_pending";
    }
    return "unchanged";
  }

  const { data: applied, error: applyError } = await service.rpc("apply_razorpay_subscription_event", {
    p_event_type: eventType,
    p_provider_subscription_id: providerId,
    p_provider_payment_id: (payment?.id ?? paymentId) || null,
    p_internal_subscription_id: input.subscriptionId,
    p_period_key: null,
  });
  if (applyError) {
    console.warn("[membership-reconcile] apply failed:", applyError.message);
    return "unchanged";
  }
  const payload = (applied ?? {}) as { success?: boolean; status?: string };
  if (payload.success !== true || payload.status !== "active") {
    return "unchanged";
  }

  scheduleMembershipEmailFromVerifiedEvent({
    providerEvent: eventType,
    subscriptionId: input.subscriptionId,
    providerSubscriptionId: providerId,
    providerPaymentId: (payment?.id ?? paymentId) || null,
    checkout: "membership",
  });

  return "activated";
}