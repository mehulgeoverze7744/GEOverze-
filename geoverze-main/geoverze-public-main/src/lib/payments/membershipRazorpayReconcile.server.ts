/**
 * Reconcile pending GVRZE memberships against Razorpay when webhooks or verify lag.
 * Uses service role only after the caller proves row ownership via the user client.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { scheduleMembershipEmailFromVerifiedEvent } from "@/lib/notifications/membershipEmails.server";

import {
  normalizeRazorpayPaymentId,
  paymentReadyForMembershipActivation,
  pickVerifiedOrderPayment,
  resolveReconcileEventType,
  shouldReleaseMembershipCheckout,
} from "./membershipRazorpayReconcileLogic";
import {
  fetchRazorpayOrder,
  fetchRazorpayPayment,
  fetchRazorpayPaymentsForOrder,
  fetchRazorpayPaymentsForSubscription,
  fetchRazorpaySubscription,
  type RazorpayPayment,
} from "./razorpayServer";
import { confirmMembershipFromRazorpayApiPayment } from "./membershipRazorpayActivate.server";

function serviceClient(): SupabaseClient | null {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) return null;
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

const PENDING_DB_STATUSES = new Set(["pending", "incomplete", "past_due"]);

export type ReconcileMembershipOutcome =
  | "activated"
  | "billing_reconciled"
  | "billing_failed"
  | "authorized_pending"
  | "unchanged"
  | "unavailable";

export type ReconcilePendingSummary = {
  subscriptionId: string;
  outcome: ReconcileMembershipOutcome;
};

function paymentSnapshot(payment: RazorpayPayment | null) {
  if (!payment) return null;
  return {
    id: payment.id,
    status: payment.status,
    captured: payment.captured,
    amount: payment.amount,
  };
}

async function loadCapturedPayment(paymentId: string): Promise<RazorpayPayment | null> {
  try {
    return await fetchRazorpayPayment(paymentId);
  } catch {
    return null;
  }
}

async function hasPendingBillingPayment(
  userClient: SupabaseClient,
  subscriptionId: string,
): Promise<boolean> {
  const { data, error } = await userClient
    .from("billing_payments")
    .select("id")
    .eq("subscription_id", subscriptionId)
    .eq("status", "pending")
    .limit(1)
    .maybeSingle();
  if (error) return false;
  return Boolean(data?.id);
}

async function releasePendingMembershipCheckout(input: {
  service: SupabaseClient;
  subscriptionId: string;
  reason: string;
}): Promise<void> {
  await input.service.rpc("release_membership_checkout_attempt", {
    p_subscription_id: input.subscriptionId,
    p_reason: input.reason.slice(0, 500),
  });
}

async function loadLatestBillingStatus(
  userClient: SupabaseClient,
  subscriptionId: string,
): Promise<{ status: string; provider_payment_id: string | null } | null> {
  const { data } = await userClient
    .from("billing_payments")
    .select("status, provider_payment_id")
    .eq("subscription_id", subscriptionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return {
    status: (data.status as string) ?? "",
    provider_payment_id: (data.provider_payment_id as string | null) ?? null,
  };
}

async function markPendingBillingFailed(input: {
  service: SupabaseClient;
  subscriptionId: string;
  failureReason: string;
  providerPaymentId?: string | null;
}): Promise<void> {
  const patch: {
    status: string;
    failure_reason: string;
    provider_payment_id?: string;
  } = {
    status: "failed",
    failure_reason: input.failureReason.slice(0, 500),
  };
  const payId = normalizeRazorpayPaymentId(input.providerPaymentId);
  if (payId) patch.provider_payment_id = payId;
  await input.service
    .from("billing_payments")
    .update(patch)
    .eq("subscription_id", input.subscriptionId)
    .eq("status", "pending");
}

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

  const service = serviceClient();
  const latestBillingEarly = await loadLatestBillingStatus(input.userClient, input.subscriptionId);
  if (
    service &&
    shouldReleaseMembershipCheckout({
      dbSubscriptionStatus: sub.status,
      latestBillingStatus: latestBillingEarly?.status,
    })
  ) {
    await releasePendingMembershipCheckout({
      service,
      subscriptionId: input.subscriptionId,
      reason: `billing_${latestBillingEarly?.status ?? "terminal"}`,
    });
    return "billing_failed";
  }

  const membershipAlreadyActive =
    sub.status === "active" || sub.status === "trialing";
  const healStaleBilling =
    membershipAlreadyActive && (await hasPendingBillingPayment(input.userClient, input.subscriptionId));
  if (!PENDING_DB_STATUSES.has(sub.status) && !healStaleBilling) return "unchanged";

  const providerId = sub.provider_subscription_id ?? "";
  if (!providerId.startsWith("sub_") && !providerId.startsWith("order_")) {
    return "unchanged";
  }

  if (!service) return "unavailable";

  let razorpaySubStatus = "";
  let orderAmountMinor: number | null = null;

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
      orderAmountMinor = rzpOrder.amount;
      if (rzpOrder.status === "paid") {
        razorpaySubStatus = "active";
      }
    } catch {
      return "unchanged";
    }
  }

  let paymentId = normalizeRazorpayPaymentId(input.providerPaymentId);
  if (!paymentId) {
    const { data: billingRow } = await input.userClient
      .from("billing_payments")
      .select("provider_payment_id, charge_amount_minor")
      .eq("subscription_id", input.subscriptionId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    paymentId = normalizeRazorpayPaymentId(billingRow?.provider_payment_id);
    if (orderAmountMinor == null && typeof billingRow?.charge_amount_minor === "number") {
      orderAmountMinor = billingRow.charge_amount_minor;
    }
  }

  let payment: RazorpayPayment | null = null;
  if (paymentId) {
    payment = await loadCapturedPayment(paymentId);
  }

  if (
    !payment &&
    providerId.startsWith("sub_") &&
    (razorpaySubStatus === "active" || razorpaySubStatus === "authenticated")
  ) {
    try {
      const subPayments = await fetchRazorpayPaymentsForSubscription(providerId);
      const ready = subPayments.find((p) =>
        paymentReadyForMembershipActivation(paymentSnapshot(p)),
      );
      if (ready) {
        payment = ready;
      }
    } catch {
      payment = null;
    }
  }

  if (
    !payment &&
    providerId.startsWith("order_") &&
    razorpaySubStatus === "active"
  ) {
    try {
      const orderPayments = await fetchRazorpayPaymentsForOrder(providerId);
      const picked = pickVerifiedOrderPayment(
        orderPayments.map((p) => paymentSnapshot(p)!),
        orderAmountMinor ?? 0,
      );
      if (picked?.id) {
        payment = await loadCapturedPayment(picked.id);
      }
    } catch {
      payment = null;
    }
  }

  const eventType = resolveReconcileEventType({
    razorpaySubscriptionStatus: razorpaySubStatus,
    payment: paymentSnapshot(payment),
    requireVerifiedPayment: healStaleBilling,
  });

  const verifiedPaymentId = normalizeRazorpayPaymentId(payment?.id);

  if (
    verifiedPaymentId &&
    paymentReadyForMembershipActivation(paymentSnapshot(payment)) &&
    PENDING_DB_STATUSES.has(sub.status)
  ) {
    const activated = await confirmMembershipFromRazorpayApiPayment({
      userClient: input.userClient,
      subscriptionId: input.subscriptionId,
      providerPaymentId: verifiedPaymentId,
    });
    if (activated === "activated") return "activated";
  }

  if (!eventType) {
    if (
      razorpaySubStatus === "authenticated" ||
      payment?.status === "authorized" ||
      payment?.status === "created"
    ) {
      if (verifiedPaymentId) {
        await service
          .from("billing_payments")
          .update({ provider_payment_id: verifiedPaymentId })
          .eq("subscription_id", input.subscriptionId)
          .eq("status", "pending");
      }
      return "authorized_pending";
    }
    if (payment?.status === "failed") {
      await markPendingBillingFailed({
        service,
        subscriptionId: input.subscriptionId,
        failureReason: "Razorpay reported payment failed",
        providerPaymentId: payment.id,
      });
      if (PENDING_DB_STATUSES.has(sub.status)) {
        await releasePendingMembershipCheckout({
          service,
          subscriptionId: input.subscriptionId,
          reason: "razorpay_payment_failed",
        });
      }
      return "billing_failed";
    }
    if (
      shouldReleaseMembershipCheckout({
        dbSubscriptionStatus: sub.status,
        latestBillingStatus: latestBillingEarly?.status,
        razorpaySubscriptionStatus: razorpaySubStatus,
        razorpayPaymentStatus: payment?.status,
      })
    ) {
      await releasePendingMembershipCheckout({
        service,
        subscriptionId: input.subscriptionId,
        reason: `razorpay_sub_${razorpaySubStatus || "unknown"}`,
      });
      return "billing_failed";
    }
    return "unchanged";
  }

  if (healStaleBilling && !verifiedPaymentId) {
    return "unchanged";
  }

  const { data: applied, error: applyError } = await service.rpc("apply_razorpay_subscription_event", {
    p_event_type: eventType,
    p_provider_subscription_id: providerId,
    p_provider_payment_id: verifiedPaymentId,
    p_internal_subscription_id: input.subscriptionId,
    p_period_key: null,
  });
  if (applyError) {
    console.warn("[membership-reconcile] apply failed:", applyError.message);
    return "unchanged";
  }
  const payload = (applied ?? {}) as { success?: boolean; status?: string };
  if (payload.success !== true) {
    return "unchanged";
  }
  if (!healStaleBilling && payload.status !== "active") {
    return "unchanged";
  }

  if (!healStaleBilling) {
    scheduleMembershipEmailFromVerifiedEvent({
      providerEvent: eventType,
      subscriptionId: input.subscriptionId,
      providerSubscriptionId: providerId,
      providerPaymentId: verifiedPaymentId,
      checkout: "membership",
    });
    return "activated";
  }

  return "billing_reconciled";
}

/** Pending billing rows whose membership may already be active (stale history). */
export async function reconcileAllStaleBillingPaymentsForUser(
  userClient: SupabaseClient,
): Promise<ReconcilePendingSummary[]> {
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return [];

  const { data: pendingRows, error: pendingError } = await userClient
    .from("billing_payments")
    .select("subscription_id, provider_payment_id")
    .eq("user_id", authData.user.id)
    .eq("provider", "razorpay")
    .eq("status", "pending")
    .not("subscription_id", "is", null);
  if (pendingError || !pendingRows?.length) return [];

  const bySubscription = new Map<string, string | null>();
  for (const row of pendingRows) {
    const subId = row.subscription_id as string;
    if (!subId || bySubscription.has(subId)) continue;
    bySubscription.set(
      subId,
      normalizeRazorpayPaymentId(row.provider_payment_id as string | null),
    );
  }

  const results: ReconcilePendingSummary[] = [];
  for (const [subscriptionId, providerPaymentId] of bySubscription) {
    const outcome = await reconcileMembershipFromRazorpay({
      userClient,
      subscriptionId,
      providerPaymentId,
    });
    results.push({ subscriptionId, outcome });
  }
  return results;
}

/** Reconcile every pending Razorpay membership row for the signed-in user (billing recovery). */
export async function reconcileAllPendingMembershipsForUser(
  userClient: SupabaseClient,
): Promise<ReconcilePendingSummary[]> {
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return [];

  const results: ReconcilePendingSummary[] = [];
  const seen = new Set<string>();

  const stale = await reconcileAllStaleBillingPaymentsForUser(userClient);
  for (const row of stale) {
    seen.add(row.subscriptionId);
    results.push(row);
  }

  const { data: subs, error: subsError } = await userClient
    .from("user_subscriptions")
    .select("id")
    .eq("user_id", authData.user.id)
    .eq("provider_name", "razorpay")
    .in("status", ["pending", "incomplete", "past_due"]);
  if (!subsError && subs?.length) {
    for (const sub of subs) {
      if (seen.has(sub.id)) continue;
      const { data: billing } = await userClient
        .from("billing_payments")
        .select("provider_payment_id")
        .eq("subscription_id", sub.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const outcome = await reconcileMembershipFromRazorpay({
        userClient,
        subscriptionId: sub.id,
        providerPaymentId: normalizeRazorpayPaymentId(billing?.provider_payment_id),
      });
      results.push({ subscriptionId: sub.id, outcome });
      seen.add(sub.id);
    }
  }
  return results;
}