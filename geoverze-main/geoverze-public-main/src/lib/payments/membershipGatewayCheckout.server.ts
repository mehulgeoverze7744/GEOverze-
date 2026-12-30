/**
 * Provider-aware membership checkout (Cashfree primary, Razorpay secondary).
 * Razorpay path delegates to the existing create/verify functions.
 */

import { createServerFn } from "@tanstack/react-start";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { GST_CONFIG, calcGst } from "@/features/pricing/lib/gstConfig";
import { quoteGvrzeCoupon, reserveGvrzeCoupon } from "@/lib/coupons/couponService.server";
import { assertRateLimit } from "./paymentRateLimit";
import { evaluateMembershipCheckoutIntent } from "@/features/pricing/lib/membershipCheckoutGuard";
import { loadMembershipForCheckout } from "@/features/pricing/lib/loadMembershipForCheckout";
import { friendlyMembershipRpcError } from "@/features/pricing/lib/subscriptionServerFns";
import { getPaymentOrchestrator, checkoutIdempotencyKey } from "./PaymentOrchestrator";
import { getPaymentEnvironment } from "./gatewayRuntime";
import { isCashfreeServerConfigured } from "./cashfreeEnv";
import { isRazorpayServerConfigured } from "./razorpayServer";
import {
  createCashfreeOrder,
  createCashfreeSubscription,
  fetchCashfreeOrder,
  fetchCashfreePaymentsForOrder,
  manageCashfreeSubscription,
  sandboxCustomerPhone,
  CashfreeApiError,
} from "./cashfreeClient.server";
import { cashfreeOrderId, cashfreeSubscriptionId, paiseToCashfreeRupees } from "./cashfreeIds";
import { decideCashfreeReconcile } from "./cashfreeReconcileLogic";
import { resolveSubscriptionBillingPath, renewalCopy } from "./SubscriptionBillingService";
import { getCashfreeEnvironmentName } from "./cashfreeEnv";
import type { CustomerGatewayId, SubscriptionBillingPath } from "./types";
import { offerAlternateGateway } from "./gatewaySelection";
import {
  checkoutRenewalDisclaimer,
  isOneTimeMembershipPlan,
  membershipCheckoutPriceLabel,
} from "@/features/pricing/lib/membershipPaymentModel";

function makeUserClient(accessToken: string): SupabaseClient {
  const url = process.env["VITE_SUPABASE_URL"];
  const anonKey = process.env["VITE_SUPABASE_ANON_KEY"];
  if (!url || !anonKey) throw new Error("Supabase not configured.");
  return createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

function makeServiceClient(): SupabaseClient {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) throw new Error("Supabase service role not configured.");
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

function publicOrigin(): string {
  return (
    process.env["PUBLIC_SITE_URL"] ??
    process.env["GVRZE_PUBLIC_ORIGIN"] ??
    "http://localhost:8080"
  ).replace(/\/$/, "");
}

async function catalogChargePaise(tier: string, interval: string) {
  const svc = makeServiceClient();
  const { data, error } = await svc
    .from("subscription_plans")
    .select("monthly_price_cents, annual_price_cents, active")
    .eq("tier", tier)
    .single();
  if (error || !data) throw new Error(`Unknown plan: ${tier}`);
  if (!data.active) throw new Error(`Plan ${tier} is not available.`);
  const catalogRupees =
    interval === "annual"
      ? Number(data.annual_price_cents ?? 0)
      : Number(data.monthly_price_cents ?? 0);
  if (catalogRupees <= 0) throw new Error("This plan cannot be billed.");
  const gst = calcGst(catalogRupees, GST_CONFIG);
  return {
    catalogRupees,
    baseMinor: Math.round(gst.baseRupees * 100),
    gstMinor: Math.round(gst.gstRupees * 100),
    chargeMinor: Math.round(gst.totalRupees * 100),
  };
}

const CreateSchema = z.object({
  access_token: z.string().min(10),
  plan_tier: z.enum(["basic", "pro", "advance"]),
  billing_interval: z.enum(["monthly", "annual"]),
  provider: z.enum(["cashfree", "razorpay"]).optional(),
  billing_path: z.enum(["automatic", "manual"]).optional(),
  coupon_code: z.string().max(64).optional(),
  billing_details: z.object({
    display_name: z.string().min(1).max(200),
    line1: z.string().min(1).max(300),
    line2: z.string().max(300).optional(),
    city: z.string().min(1).max(100),
    state: z.string().min(1).max(100),
    pincode: z.string().min(4).max(10),
    country: z.string().max(100).optional(),
    gstin: z.string().max(20).optional(),
    phone: z.string().max(20).optional(),
  }),
});

export type MembershipGatewayCheckoutResult = {
  provider: CustomerGatewayId;
  billing_path: SubscriptionBillingPath;
  renewal_copy: string;
  already_active: boolean;
  checkout_blocked: boolean;
  block_reason: "already_active" | "pending_authorization" | null;
  existing_plan_tier: string | null;
  is_upgrade: boolean;
  upgrade_payment_id: string | null;
  subscription_id: string;
  payment_session_id: string | null;
  provider_order_id: string;
  provider_subscription_id: string;
  checkout_mode: "subscription" | "order";
  razorpay_key_id: string;
  base_amount_minor: number;
  gst_amount_minor: number;
  charge_amount_minor: number;
  charge_currency: string;
  gst_rate_percent: number;
  gst_label: string;
  price_label: string;
  promotion_applied: boolean;
  test_mode: boolean;
  cashfree_mode: "sandbox" | "production";
};

export const getCheckoutGatewaysFn = createServerFn({ method: "GET" }).handler(async () => {
  const orchestrator = getPaymentOrchestrator();
  const razorpayConfigured = isRazorpayServerConfigured();
  const gateways = orchestrator.listGatewayAvailability({
    cashfreeConfigured: isCashfreeServerConfigured(),
    razorpayConfigured,
  });
  return {
    gateways,
    defaultProvider: orchestrator.defaultProvider(razorpayConfigured),
    paymentEnvironment: getPaymentEnvironment(),
    liveBlocked: true,
  };
});

export const createMembershipCheckoutFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => CreateSchema.parse(raw))
  .handler(async ({ data }): Promise<MembershipGatewayCheckoutResult> => {
    assertRateLimit(`mem-create:${data.access_token.slice(-24)}`, 8, 60_000);
    if (data.plan_tier === "advance") {
      throw new Error("Advance membership is coming soon and cannot be purchased yet.");
    }

    const orchestrator = getPaymentOrchestrator();
    const provider = orchestrator.resolveProvider(data.provider, isRazorpayServerConfigured());

    if (provider === "razorpay") {
      const { createRazorpaySubscriptionFn } = await import(
        "@/features/pricing/lib/subscriptionServerFns"
      );
      const rzp = await createRazorpaySubscriptionFn({
        data: {
          access_token: data.access_token,
          plan_tier: data.plan_tier,
          billing_interval: data.billing_interval,
          idempotency_key: checkoutIdempotencyKey({
            provider: "razorpay",
            purpose: "SUBSCRIPTION",
            subject: `${data.plan_tier}:${data.billing_interval}`,
          }),
          billing_details: data.billing_details,
          ...(data.coupon_code ? { coupon_code: data.coupon_code } : {}),
        },
      });
      const billingPath: SubscriptionBillingPath = isOneTimeMembershipPlan(data.plan_tier)
        ? "manual"
        : rzp.checkout_mode === "subscription"
          ? "automatic"
          : "manual";
      return {
        provider: "razorpay",
        billing_path: billingPath,
        renewal_copy: isOneTimeMembershipPlan(data.plan_tier)
          ? checkoutRenewalDisclaimer({
              planTier: data.plan_tier,
              billingInterval: data.billing_interval,
              gateway: "razorpay",
              isUpgrade: false,
            })
          : renewalCopy(billingPath, data.billing_interval),
        already_active: rzp.already_active,
        checkout_blocked: rzp.checkout_blocked,
        block_reason: rzp.block_reason,
        existing_plan_tier: rzp.existing_plan_tier,
        is_upgrade: rzp.is_upgrade,
        upgrade_payment_id: rzp.upgrade_payment_id,
        subscription_id: rzp.subscription_id,
        payment_session_id: null,
        provider_order_id: rzp.razorpay_order_id,
        provider_subscription_id: rzp.razorpay_subscription_id,
        checkout_mode: rzp.checkout_mode,
        razorpay_key_id: rzp.razorpay_key_id,
        base_amount_minor: rzp.base_amount_minor,
        gst_amount_minor: rzp.gst_amount_minor,
        charge_amount_minor: rzp.charge_amount_minor,
        charge_currency: rzp.charge_currency,
        gst_rate_percent: rzp.gst_rate_percent,
        gst_label: rzp.gst_label,
        price_label: rzp.price_label,
        promotion_applied: rzp.promotion_applied,
        test_mode: rzp.test_mode,
        cashfree_mode: "sandbox",
      };
    }

    if (!isCashfreeServerConfigured()) {
      throw new Error("Cashfree is not configured. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY for sandbox.");
    }

    const sb = makeUserClient(data.access_token);
    const existingRow = await loadMembershipForCheckout(sb);
    const lastFailed =
      existingRow &&
      (existingRow as { last_payment_status?: string }).last_payment_status === "failed";
    const intent = evaluateMembershipCheckoutIntent({
      existing:
        existingRow && lastFailed && existingRow.status !== "active"
          ? { ...existingRow, status: "past_due" }
          : existingRow,
      targetTier: data.plan_tier,
      targetInterval: data.billing_interval,
    });
    if (intent.action === "already_active" && existingRow) {
      return {
        provider: "cashfree",
        billing_path: "manual",
        renewal_copy: renewalCopy("manual", data.billing_interval),
        already_active: intent.action === "already_active",
        checkout_blocked: true,
        block_reason: intent.action,
        existing_plan_tier: existingRow.plan_tier,
        is_upgrade: false,
        upgrade_payment_id: null,
        subscription_id: existingRow.id,
        payment_session_id: null,
        provider_order_id: "",
        provider_subscription_id: "",
        checkout_mode: "order",
        razorpay_key_id: "",
        base_amount_minor: 0,
        gst_amount_minor: 0,
        charge_amount_minor: 0,
        charge_currency: "INR",
        gst_rate_percent: GST_CONFIG.ratePercent,
        gst_label: GST_CONFIG.taxLabel,
        price_label: "",
        promotion_applied: false,
        test_mode: true,
        cashfree_mode: getCashfreeEnvironmentName(),
      };
    }

    let amounts = await catalogChargePaise(data.plan_tier, data.billing_interval);
    const { data: userResEarly } = await sb.auth.getUser();
    let cashfreeCouponQuote: Awaited<ReturnType<typeof quoteGvrzeCoupon>> | null = null;
    if (data.coupon_code?.trim() && intent.action !== "upgrade") {
      cashfreeCouponQuote = await quoteGvrzeCoupon({
        code: data.coupon_code,
        checkoutType: "membership",
        amountMinor: amounts.chargeMinor,
        redeemerUserId: userResEarly.user?.id ?? null,
      });
      if ("error" in cashfreeCouponQuote) throw new Error(cashfreeCouponQuote.error);
      const gst = calcGst(cashfreeCouponQuote.payableMinor / 100, GST_CONFIG);
      amounts = {
        catalogRupees: amounts.catalogRupees,
        baseMinor: Math.round(gst.baseRupees * 100),
        gstMinor: Math.round(gst.gstRupees * 100),
        chargeMinor: cashfreeCouponQuote.payableMinor,
      };
    }
    const idempotencyKey = checkoutIdempotencyKey({
      provider: "cashfree",
      purpose: data.plan_tier === existingRow?.plan_tier ? "SUBSCRIPTION" : "SUBSCRIPTION",
      subject: `${data.plan_tier}:${data.billing_interval}:${intent.action}`,
    });

    const customer = {
      id: data.access_token.slice(-24).replace(/[^A-Za-z0-9_-]/g, "x"),
      name: data.billing_details.display_name,
      email: "",
      phone: sandboxCustomerPhone(data.billing_details.phone),
    };

    const { data: userRes } = await sb.auth.getUser();
    customer.email = userRes.user?.email ?? "";
    customer.id = (userRes.user?.id ?? customer.id).replace(/-/g, "").slice(0, 50);

    let billingPath: SubscriptionBillingPath =
      isOneTimeMembershipPlan(data.plan_tier) || data.billing_path === "manual"
        ? "manual"
        : "automatic";
    let checkoutMode: "subscription" | "order" = "order";
    let providerSubId = "";
    let providerOrderId = "";
    let paymentSessionId = "";
    let recurringCreated = false;

    if (
      !cashfreeCouponQuote &&
      !isOneTimeMembershipPlan(data.plan_tier) &&
      intent.action !== "upgrade" &&
      billingPath === "automatic"
    ) {
      const tempSubId = cashfreeSubscriptionId(userRes.user?.id ?? crypto.randomUUID());
      try {
        const created = await createCashfreeSubscription({
          subscriptionId: tempSubId,
          customer,
          plan: {
            type: "PERIODIC",
            amountRupees: paiseToCashfreeRupees(amounts.chargeMinor),
            intervalType: data.billing_interval === "annual" ? "YEAR" : "MONTH",
            intervals: 1,
            maxCycles: data.billing_interval === "annual" ? 10 : 120,
            planName: `gvrze_${data.plan_tier}_${data.billing_interval}`,
          },
          returnUrl: `${publicOrigin()}/pricing/payment-result?order_id={order_id}`,
          idempotencyKey,
        });
        providerSubId = created.subscription_id ?? tempSubId;
        paymentSessionId = created.subscription_session_id ?? "";
        checkoutMode = "subscription";
        recurringCreated = Boolean(providerSubId);
      } catch (err) {
        const status = err instanceof CashfreeApiError ? err.status : 0;
        if (status >= 500) throw err;
        recurringCreated = false;
      }
    }

    billingPath = resolveSubscriptionBillingPath({
      requested: data.billing_path,
      provider: "cashfree",
      providerSupportsRecurring: true,
      recurringCreated,
    });

    if (!recurringCreated) {
      const merchantOrderId = cashfreeOrderId(crypto.randomUUID());
      const order = await createCashfreeOrder({
        orderId: merchantOrderId,
        amountRupees: paiseToCashfreeRupees(amounts.chargeMinor),
        customer,
        returnUrl: `${publicOrigin()}/pricing/payment-result?order_id={order_id}`,
        tags: {
          checkout: intent.action === "upgrade" ? "membership_upgrade" : "membership",
          plan_tier: data.plan_tier,
          billing_interval: data.billing_interval,
          purpose: "SUBSCRIPTION",
        },
        idempotencyKey,
      });
      providerOrderId = order.order_id ?? merchantOrderId;
      paymentSessionId = order.payment_session_id ?? "";
      checkoutMode = "order";
    }

    const chargeMinor =
      intent.action === "upgrade" ? amounts.chargeMinor : amounts.chargeMinor;

    if (intent.action === "upgrade" && existingRow) {
      const { data: upgradeRpc, error: upgradeError } = await sb.rpc("begin_razorpay_upgrade", {
        p_target_plan_tier: data.plan_tier,
        p_billing_interval: data.billing_interval,
        p_idempotency_key: idempotencyKey,
      });
      if (upgradeError || !upgradeRpc) {
        throw new Error(friendlyMembershipRpcError(upgradeError?.message, "upgrade"));
      }
      const upgrade = upgradeRpc as {
        subscription_id: string;
        upgrade_payment_id: string;
        charge_amount_minor: number;
        base_amount_minor: number;
        gst_amount_minor: number;
      };
      const rupees = Number(upgrade.charge_amount_minor) / 100;
      return {
        provider: "cashfree",
        billing_path: "manual",
        renewal_copy: renewalCopy("manual", data.billing_interval),
        already_active: false,
        checkout_blocked: false,
        block_reason: null,
        existing_plan_tier: existingRow.plan_tier,
        is_upgrade: true,
        upgrade_payment_id: upgrade.upgrade_payment_id,
        subscription_id: upgrade.subscription_id,
        payment_session_id: paymentSessionId,
        provider_order_id: providerOrderId,
        provider_subscription_id: "",
        checkout_mode: "order",
        razorpay_key_id: "",
        base_amount_minor: Number(upgrade.base_amount_minor),
        gst_amount_minor: Number(upgrade.gst_amount_minor),
        charge_amount_minor: Number(upgrade.charge_amount_minor),
        charge_currency: "INR",
        gst_rate_percent: GST_CONFIG.ratePercent,
        gst_label: GST_CONFIG.taxLabel,
        price_label: `₹${rupees.toLocaleString("en-IN")} upgrade`,
        promotion_applied: false,
        test_mode: true,
        cashfree_mode: getCashfreeEnvironmentName(),
      };
    }

    const { data: rpcResult, error } = await sb.rpc("begin_provider_subscription", {
      p_plan_tier: data.plan_tier,
      p_billing_interval: data.billing_interval,
      p_base_amount_minor: amounts.baseMinor,
      p_gst_amount_minor: amounts.gstMinor,
      p_charge_amount_minor: chargeMinor,
      p_provider: "cashfree",
      p_provider_subscription_id: providerSubId || providerOrderId,
      p_provider_plan_id: `cashfree_${data.plan_tier}_${data.billing_interval}`,
      p_idempotency_key: idempotencyKey,
      p_billing_path: billingPath,
      p_payment_environment: getPaymentEnvironment(),
    });
    if (error || !rpcResult) {
      throw new Error(friendlyMembershipRpcError(error?.message, "subscription"));
    }
    const result = rpcResult as { subscription_id: string };
    if (cashfreeCouponQuote && !("error" in cashfreeCouponQuote)) {
      const { data: payRow } = await makeServiceClient()
        .from("billing_payments")
        .select("id")
        .eq("subscription_id", result.subscription_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      await reserveGvrzeCoupon({
        quote: cashfreeCouponQuote,
        redeemerUserId: userRes.user?.id ?? userResEarly.user?.id ?? null,
        billingPaymentId: (payRow as { id?: string } | null)?.id ?? null,
      });
    }
    const price_label = membershipCheckoutPriceLabel({
      chargeMinor: amounts.chargeMinor,
      planTier: data.plan_tier,
      billingInterval: data.billing_interval,
    });

    return {
      provider: "cashfree",
      billing_path: billingPath,
      renewal_copy: isOneTimeMembershipPlan(data.plan_tier)
        ? checkoutRenewalDisclaimer({
            planTier: data.plan_tier,
            billingInterval: data.billing_interval,
            gateway: "cashfree",
            isUpgrade: false,
          })
        : renewalCopy(billingPath, data.billing_interval),
      already_active: false,
      checkout_blocked: false,
      block_reason: null,
      existing_plan_tier: existingRow?.plan_tier ?? null,
      is_upgrade: false,
      upgrade_payment_id: null,
      subscription_id: result.subscription_id,
      payment_session_id: paymentSessionId,
      provider_order_id: providerOrderId,
      provider_subscription_id: providerSubId,
      checkout_mode: checkoutMode,
      razorpay_key_id: "",
      base_amount_minor: amounts.baseMinor,
      gst_amount_minor: amounts.gstMinor,
      charge_amount_minor: amounts.chargeMinor,
      charge_currency: "INR",
      gst_rate_percent: GST_CONFIG.ratePercent,
      gst_label: GST_CONFIG.taxLabel,
      price_label,
      promotion_applied: Boolean(cashfreeCouponQuote),
      test_mode: true,
      cashfree_mode: getCashfreeEnvironmentName(),
    };
  });

const VerifySchema = z.object({
  access_token: z.string().min(10),
  provider: z.enum(["cashfree", "razorpay"]),
  subscription_id: z.string().uuid(),
  provider_order_id: z.string().min(1).optional(),
  provider_subscription_id: z.string().min(1).optional(),
  provider_payment_id: z.string().min(1).optional(),
  rzp_payment_id: z.string().min(1).optional(),
  rzp_signature: z.string().min(1).optional(),
  rzp_order_id: z.string().min(1).optional(),
  rzp_subscription_id: z.string().min(1).optional(),
  upgrade_payment_id: z.string().uuid().optional(),
});

export const verifyMembershipPaymentFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => VerifySchema.parse(raw))
  .handler(async ({ data }) => {
    if (data.provider === "razorpay") {
      const { verifyRazorpaySubscriptionFn } = await import(
        "@/features/pricing/lib/subscriptionServerFns"
      );
      return verifyRazorpaySubscriptionFn({
        data: {
          access_token: data.access_token,
          subscription_id: data.subscription_id,
          rzp_payment_id: data.rzp_payment_id ?? data.provider_payment_id ?? "",
          rzp_signature: data.rzp_signature ?? "",
          ...(data.rzp_order_id || data.provider_order_id
            ? { rzp_order_id: data.rzp_order_id ?? data.provider_order_id }
            : {}),
          ...(data.rzp_subscription_id || data.provider_subscription_id
            ? { rzp_subscription_id: data.rzp_subscription_id ?? data.provider_subscription_id }
            : {}),
          ...(data.upgrade_payment_id ? { upgrade_payment_id: data.upgrade_payment_id } : {}),
        },
      });
    }

    const sb = makeUserClient(data.access_token);
    const { data: sub, error } = await sb
      .from("user_subscriptions")
      .select("id, provider_name, provider_subscription_id, status, plan_tier, billing_interval, current_period_end")
      .eq("id", data.subscription_id)
      .maybeSingle();
    if (error || !sub) throw new Error("Subscription not found.");
    if (sub.provider_name !== "cashfree") {
      throw new Error("This membership is bound to a different payment provider.");
    }

    const orderId = data.provider_order_id || (sub.provider_subscription_id?.startsWith("gvrzo") ? sub.provider_subscription_id : "");
    if (!orderId && !data.provider_subscription_id) {
      throw new Error("Cashfree order id is required to verify this payment.");
    }

    const order = orderId ? await fetchCashfreeOrder(orderId) : null;
    const payments = orderId ? await fetchCashfreePaymentsForOrder(orderId) : [];
    const decision = decideCashfreeReconcile({
      order,
      payments,
      expectedAmountMinor: 0,
    });

    if (decision.action === "wait") {
      return {
        success: true,
        activated: false,
        pending: true,
        plan_tier: sub.plan_tier,
        billing_interval: sub.billing_interval,
        current_period_end: sub.current_period_end,
        provider_payment_id: payments[0]?.cf_payment_id != null ? String(payments[0].cf_payment_id) : null,
      };
    }
    if (decision.action === "fail") {
      await sb.rpc("mark_provider_payment_failed", {
        p_subscription_id: data.subscription_id,
        p_provider: "cashfree",
        p_failure_reason: decision.reason,
      });
      throw new Error(decision.reason);
    }

    const { data: confirmed, error: confirmError } = await sb.rpc("confirm_provider_subscription", {
      p_subscription_id: data.subscription_id,
      p_provider: "cashfree",
      p_provider_payment_id: decision.paymentId,
      p_provider_subscription_id: data.provider_subscription_id || sub.provider_subscription_id,
    });
    if (confirmError) throw new Error(confirmError.message);
    const row = confirmed as { success?: boolean; idempotent?: boolean };

    const { scheduleMembershipEmailFromVerifiedEvent } =
      await import("@/lib/notifications/membershipEmails.server");
    scheduleMembershipEmailFromVerifiedEvent({
      providerEvent: "subscription.activated",
      subscriptionId: data.subscription_id,
      providerSubscriptionId: data.provider_subscription_id || sub.provider_subscription_id,
      providerPaymentId: decision.paymentId,
      checkout: "membership",
    });

    return {
      success: true,
      activated: true,
      idempotent: row?.idempotent === true,
      plan_tier: sub.plan_tier,
      billing_interval: sub.billing_interval,
      current_period_end: sub.current_period_end,
      provider_payment_id: decision.paymentId,
    };
  });

export const markMembershipPaymentFailedFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) =>
    z.object({
      access_token: z.string().min(10),
      subscription_id: z.string().uuid(),
      provider: z.enum(["cashfree", "razorpay"]),
      reason: z.string().max(500).optional(),
    }).parse(raw),
  )
  .handler(async ({ data }) => {
    const sb = makeUserClient(data.access_token);
    await sb.rpc("mark_provider_payment_failed", {
      p_subscription_id: data.subscription_id,
      p_provider: data.provider,
      p_failure_reason: data.reason ?? "customer_failed",
    });
    const alternate = offerAlternateGateway({
      failedProvider: data.provider,
      paymentStatus: "failed",
      gateways: getPaymentOrchestrator().listGatewayAvailability({
        cashfreeConfigured: isCashfreeServerConfigured(),
        razorpayConfigured: isRazorpayServerConfigured(),
      }),
    });
    return { success: true, alternate };
  });

export const cancelProviderSubscriptionFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) =>
    z.object({
      access_token: z.string().min(10),
      subscription_id: z.string().uuid(),
    }).parse(raw),
  )
  .handler(async ({ data }) => {
    const sb = makeUserClient(data.access_token);
    const { data: sub, error } = await sb
      .from("user_subscriptions")
      .select("id, provider_subscription_id, provider_name, billing_path, status")
      .eq("id", data.subscription_id)
      .single();
    if (error || !sub) throw new Error("Subscription not found.");

    if (sub.provider_name === "razorpay") {
      const { cancelRazorpaySubscriptionFn } = await import(
        "@/features/pricing/lib/subscriptionServerFns"
      );
      return cancelRazorpaySubscriptionFn({ data });
    }

    if (sub.provider_name === "cashfree" && sub.billing_path === "automatic" && sub.provider_subscription_id) {
      try {
        await manageCashfreeSubscription({
          subscriptionId: sub.provider_subscription_id,
          action: "CANCEL",
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "";
        if (!/404|not found/i.test(message)) throw err;
      }
    }

    const { error: cancelError } = await sb.rpc("request_cancel_subscription");
    if (cancelError) {
      await sb
        .from("user_subscriptions")
        .update({ cancel_at_period_end: true, updated_at: new Date().toISOString() })
        .eq("id", data.subscription_id);
    }
    return { success: true, cancel_at_period_end: true };
  });
