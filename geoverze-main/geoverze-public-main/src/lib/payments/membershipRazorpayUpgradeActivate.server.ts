/**
 * Server-side Basic→Pro (etc.) upgrade confirmation from Razorpay API truth.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import { assertCapturedPayment } from "./razorpayCrypto";
import { razorpayPaymentCaptureAnchorIso } from "./razorpayCaptureTime";
import { fetchRazorpayPayment, fetchRazorpayPaymentsForOrder } from "./razorpayServer";
import { pickVerifiedOrderPayment, paymentSnapshot } from "./membershipRazorpayReconcileLogic";
import { normalizeRazorpayPaymentId } from "./membershipRazorpayReconcileLogic";

export type UpgradeActivateOutcome =
  | "activated"
  | "unchanged"
  | "unavailable"
  | "gateway_unavailable"
  | "payment_not_captured"
  | "confirm_failed";

export async function resolveUpgradePaymentIdForUser(
  userClient: SupabaseClient,
  input: {
    upgrade_payment_id?: string | null;
    payment_id?: string | null;
    subscription_id?: string | null;
  },
): Promise<string | null> {
  if (input.upgrade_payment_id) {
    const { data } = await userClient
      .from("billing_payments")
      .select("id, metadata")
      .eq("id", input.upgrade_payment_id)
      .maybeSingle();
    if (data && (data.metadata as { payment_type?: string })?.payment_type === "upgrade") {
      return data.id as string;
    }
  }

  const payId = normalizeRazorpayPaymentId(input.payment_id);
  if (payId) {
    const { data: byPay } = await userClient
      .from("billing_payments")
      .select("id, metadata")
      .eq("provider_payment_id", payId)
      .eq("metadata->>payment_type", "upgrade")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (byPay?.id) return byPay.id as string;

    try {
      const payment = await fetchRazorpayPayment(payId);
      const orderId = payment.order_id ?? "";
      if (orderId.startsWith("order_")) {
        const { data: byOrder } = await userClient
          .from("billing_payments")
          .select("id")
          .eq("provider_subscription_id", orderId)
          .eq("metadata->>payment_type", "upgrade")
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (byOrder?.id) return byOrder.id as string;
      }
    } catch {
      /* gateway unavailable — fall through */
    }
  }

  if (input.subscription_id) {
    const { data: pending } = await userClient
      .from("billing_payments")
      .select("id")
      .eq("subscription_id", input.subscription_id)
      .eq("metadata->>payment_type", "upgrade")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (pending?.id) return pending.id as string;
  }

  return null;
}

/** Verify captured upgrade order payment and call confirm_razorpay_upgrade (idempotent). */
export async function confirmUpgradeFromRazorpayApiPayment(input: {
  userClient: SupabaseClient;
  upgradePaymentId: string;
  providerPaymentId: string;
}): Promise<UpgradeActivateOutcome> {
  const payId = normalizeRazorpayPaymentId(input.providerPaymentId);
  if (!payId) return "unchanged";

  const { data: billing, error: billError } = await input.userClient
    .from("billing_payments")
    .select("id, status, charge_amount_minor, charge_currency, provider_subscription_id, metadata")
    .eq("id", input.upgradePaymentId)
    .maybeSingle();
  if (billError || !billing) return "unavailable";
  if ((billing.metadata as { payment_type?: string })?.payment_type !== "upgrade") {
    return "unavailable";
  }
  if (billing.status === "succeeded") {
    const { data: authData } = await input.userClient.auth.getUser();
    if (authData.user?.id) {
      await input.userClient.rpc("ensure_razorpay_upgrade_billing_period_for_payment", {
        p_user_id: authData.user.id,
        p_upgrade_payment_id: input.upgradePaymentId,
      });
    }
    return "activated";
  }

  const orderId = billing.provider_subscription_id ?? "";
  if (!orderId.startsWith("order_")) return "unchanged";

  const expectedMinor = Number(billing.charge_amount_minor ?? 0);
  if (expectedMinor <= 0) return "unchanged";

  let payment;
  try {
    payment = await fetchRazorpayPayment(payId);
  } catch {
    return "gateway_unavailable";
  }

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
      currency: (billing.charge_currency as string) ?? "INR",
      orderId,
    },
  );
  if (!check.ok) return "payment_not_captured";

  const captureAt = razorpayPaymentCaptureAnchorIso(payment);
  const { data: confirmResult, error: confirmError } = await input.userClient.rpc(
    "confirm_razorpay_upgrade",
    {
      p_upgrade_payment_id: input.upgradePaymentId,
      p_provider_payment_id: payId,
      p_capture_at: captureAt,
    },
  );
  if (confirmError) {
    console.warn(
      "[membership-upgrade-activate] confirm failed",
      JSON.stringify({
        upgradePaymentId: input.upgradePaymentId,
        code: confirmError.code,
        message: confirmError.message,
      }),
    );
    return "confirm_failed";
  }
  const row = (confirmResult ?? {}) as { success?: boolean };
  if (row.success !== true) return "confirm_failed";

  const { data: refreshed } = await input.userClient
    .from("billing_payments")
    .select("status")
    .eq("id", input.upgradePaymentId)
    .maybeSingle();
  if (refreshed?.status === "succeeded") return "activated";
  return "unchanged";
}

/** Resolve captured pay_* from upgrade order when URL omitted it. */
export async function reconcilePendingUpgradeFromRazorpayApi(input: {
  userClient: SupabaseClient;
  upgradePaymentId: string;
}): Promise<UpgradeActivateOutcome> {
  const { data: billing } = await input.userClient
    .from("billing_payments")
    .select("status, charge_amount_minor, provider_subscription_id")
    .eq("id", input.upgradePaymentId)
    .maybeSingle();
  if (!billing) return "unchanged";
  if (billing.status === "succeeded") {
    const { data: authData } = await input.userClient.auth.getUser();
    if (authData.user?.id) {
      await input.userClient.rpc("ensure_razorpay_upgrade_billing_period_for_payment", {
        p_user_id: authData.user.id,
        p_upgrade_payment_id: input.upgradePaymentId,
      });
    }
    return "activated";
  }
  const orderId = billing.provider_subscription_id ?? "";
  if (!orderId.startsWith("order_")) return "unchanged";

  let payments;
  try {
    payments = await fetchRazorpayPaymentsForOrder(orderId);
  } catch {
    return "gateway_unavailable";
  }
  const picked = pickVerifiedOrderPayment(
    payments.map((p) => paymentSnapshot(p)!),
    Number(billing.charge_amount_minor ?? 0),
  );
  if (!picked?.id) return "unchanged";

  return confirmUpgradeFromRazorpayApiPayment({
    userClient: input.userClient,
    upgradePaymentId: input.upgradePaymentId,
    providerPaymentId: picked.id,
  });
}

export type ReconcilePendingUpgradeSummary = {
  upgradePaymentId: string;
  outcome: UpgradeActivateOutcome;
};

/** Reconcile every pending Razorpay upgrade billing row for the signed-in user. */
export async function reconcileAllPendingUpgradesForUser(
  userClient: SupabaseClient,
): Promise<ReconcilePendingUpgradeSummary[]> {
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return [];

  const { data: rows, error } = await userClient
    .from("billing_payments")
    .select("id")
    .eq("user_id", authData.user.id)
    .eq("provider", "razorpay")
    .eq("status", "pending")
    .eq("metadata->>payment_type", "upgrade")
    .order("attempted_at", { ascending: false });
  if (error || !rows?.length) return [];

  const { data: healResult } = await userClient.rpc("heal_missing_upgrade_billing_periods_for_user", {
    p_user_id: authData.user.id,
  });
  if (import.meta.env.DEV && healResult && typeof healResult === "object") {
    const healed = (healResult as { healed_count?: number }).healed_count ?? 0;
    if (healed > 0) {
      console.info("[membership-upgrade-activate] healed billing periods:", healed);
    }
  }

  const results: ReconcilePendingUpgradeSummary[] = [];
  for (const row of rows) {
    const upgradePaymentId = row.id as string;
    const payIdRow = await userClient
      .from("billing_payments")
      .select("provider_payment_id")
      .eq("id", upgradePaymentId)
      .maybeSingle();
    const existingPay = normalizeRazorpayPaymentId(payIdRow.data?.provider_payment_id);
    const outcome = existingPay
      ? await confirmUpgradeFromRazorpayApiPayment({
          userClient,
          upgradePaymentId,
          providerPaymentId: existingPay,
        })
      : await reconcilePendingUpgradeFromRazorpayApi({ userClient, upgradePaymentId });
    results.push({ upgradePaymentId, outcome });
  }
  return results;
}