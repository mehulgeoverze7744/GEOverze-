/**
 * Reconcile pending Cashfree memberships when checkout or webhooks lag.
 * Always fetches status from Cashfree — never activates from client callbacks.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { scheduleMembershipEmailFromVerifiedEvent } from "@/lib/notifications/membershipEmails.server";

import { fetchCashfreeOrder, fetchCashfreePaymentsForOrder } from "./cashfreeClient.server";
import { isInternalUuid } from "./cashfreeIds";
import { decideCashfreeReconcile } from "./cashfreeReconcileLogic";

function serviceClient(): SupabaseClient | null {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) return null;
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

const PENDING_DB_STATUSES = new Set(["pending", "incomplete", "past_due"]);

export type CashfreeReconcileOutcome = "activated" | "failed" | "unchanged" | "unavailable";

export async function reconcileMembershipFromCashfree(input: {
  userClient: SupabaseClient;
  subscriptionId: string;
}): Promise<CashfreeReconcileOutcome> {
  const { data: sub, error: subError } = await input.userClient
    .from("user_subscriptions")
    .select("id, status, provider_subscription_id, provider_name")
    .eq("id", input.subscriptionId)
    .maybeSingle();
  if (subError || !sub) return "unavailable";
  if (sub.provider_name !== "cashfree") return "unchanged";
  if (!PENDING_DB_STATUSES.has(sub.status)) return "unchanged";

  const { data: billing } = await input.userClient
    .from("billing_payments")
    .select("provider_order_id, provider_payment_id, provider_subscription_id, charge_amount_minor")
    .eq("subscription_id", input.subscriptionId)
    .eq("provider", "cashfree")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const orderId =
    (billing?.provider_order_id && !isInternalUuid(billing.provider_order_id)
      ? billing.provider_order_id
      : null) ||
    (typeof sub.provider_subscription_id === "string" &&
    sub.provider_subscription_id.startsWith("gvrzo")
      ? sub.provider_subscription_id
      : null);

  if (!orderId) return "unchanged";

  let order;
  let payments;
  try {
    order = await fetchCashfreeOrder(orderId);
    payments = await fetchCashfreePaymentsForOrder(orderId);
  } catch {
    return "unavailable";
  }

  const decision = decideCashfreeReconcile({
    order,
    payments,
    expectedAmountMinor: Number(billing?.charge_amount_minor ?? 0),
  });

  if (decision.action === "wait") return "unchanged";

  if (decision.action === "fail") {
    await input.userClient.rpc("mark_provider_payment_failed", {
      p_subscription_id: input.subscriptionId,
      p_provider: "cashfree",
      p_failure_reason: decision.reason,
    });
    return "failed";
  }

  const { data: confirmed, error: confirmError } = await input.userClient.rpc(
    "confirm_provider_subscription",
    {
      p_subscription_id: input.subscriptionId,
      p_provider: "cashfree",
      p_provider_payment_id: decision.paymentId,
      p_provider_subscription_id: sub.provider_subscription_id,
    },
  );
  if (confirmError) {
    const service = serviceClient();
    if (!service) return "unavailable";
    const { data: applied, error: applyError } = await service.rpc("apply_razorpay_subscription_event", {
      p_event_type: "subscription.charged",
      p_provider_subscription_id: sub.provider_subscription_id ?? orderId,
      p_provider_payment_id: decision.paymentId,
      p_internal_subscription_id: input.subscriptionId,
      p_period_key: null,
    });
    if (applyError) {
      console.warn("[cashfree-membership-reconcile] apply failed:", applyError.message);
      return "unchanged";
    }
    const payload = (applied ?? {}) as { success?: boolean; status?: string };
    if (payload.success !== true || payload.status !== "active") return "unchanged";
  } else {
    const row = confirmed as { success?: boolean };
    if (row?.success !== true) return "unchanged";
  }

  scheduleMembershipEmailFromVerifiedEvent({
    providerEvent: "subscription.activated",
    subscriptionId: input.subscriptionId,
    providerSubscriptionId: sub.provider_subscription_id ?? orderId,
    providerPaymentId: decision.paymentId,
    checkout: "membership",
  });

  return "activated";
}

export async function reconcileAllPendingCashfreeMembershipsForUser(
  userClient: SupabaseClient,
): Promise<Array<{ subscriptionId: string; outcome: CashfreeReconcileOutcome }>> {
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return [];

  const { data: subs, error: subsError } = await userClient
    .from("user_subscriptions")
    .select("id")
    .eq("user_id", authData.user.id)
    .eq("provider_name", "cashfree")
    .in("status", ["pending", "incomplete", "past_due"]);
  if (subsError || !subs?.length) return [];

  const results: Array<{ subscriptionId: string; outcome: CashfreeReconcileOutcome }> = [];
  for (const sub of subs) {
    const outcome = await reconcileMembershipFromCashfree({
      userClient,
      subscriptionId: sub.id,
    });
    results.push({ subscriptionId: sub.id, outcome });
  }
  return results;
}
