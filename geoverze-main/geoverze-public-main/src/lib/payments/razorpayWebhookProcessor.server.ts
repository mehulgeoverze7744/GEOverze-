/**
 * Razorpay webhook business logic — shared by POST /api/webhooks/razorpay.
 * Reuses canonical membership RPCs and Gstore fulfilment; never activates on signature alone.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import { assertCapturedPayment } from "./razorpayCrypto.ts";
import { razorpayPaymentCaptureAnchorIso } from "./razorpayCaptureTime.ts";
import { fetchRazorpayPayment } from "./razorpayServer.ts";
import { normalizeRazorpayPaymentId } from "./membershipRazorpayReconcileLogic.ts";
import {
  extractGstoreWebhookRefs,
  extractSubscriptionWebhookRefs,
  isMembershipCommerceWebhook,
  isMembershipOrderWebhook,
  isMembershipSubscriptionPaymentWebhook,
  isRecurringRazorpaySubscriptionRef,
  RAZORPAY_PAYMENT_CAPTURE_EVENTS,
  RAZORPAY_SUBSCRIPTION_EVENTS,
  shouldProcessGstoreWebhookEvent,
  type RazorpayWebhookEnvelope,
} from "./razorpayWebhookLogic.ts";

export { RAZORPAY_PAYMENT_CAPTURE_EVENTS, shouldProcessGstoreWebhookEvent };

export type WebhookProcessResult =
  | { ok: true; area: string; detail?: string }
  | { ok: false; area: string; message: string; retryable?: boolean };

async function loadMembershipSubscription(input: {
  supabase: SupabaseClient;
  internalSubscriptionId: string | null;
  orderOrSubId: string | null;
}): Promise<{ id: string; user_id: string; provider_subscription_id: string | null } | null> {
  if (input.internalSubscriptionId) {
    const { data } = await input.supabase
      .from("user_subscriptions")
      .select("id, user_id, provider_subscription_id")
      .eq("id", input.internalSubscriptionId)
      .maybeSingle();
    if (data?.id && data.user_id) return data as { id: string; user_id: string; provider_subscription_id: string | null };
  }
  const orderId = input.orderOrSubId;
  if (orderId?.startsWith("order_") || orderId?.startsWith("sub_")) {
    const { data } = await input.supabase
      .from("user_subscriptions")
      .select("id, user_id, provider_subscription_id")
      .eq("provider_subscription_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data?.id && data.user_id) return data as { id: string; user_id: string; provider_subscription_id: string | null };
  }
  return null;
}

async function verifyAndConfirmMembershipOrder(input: {
  supabase: SupabaseClient;
  userId: string;
  subscriptionId: string;
  orderId: string;
  payId: string;
}): Promise<WebhookProcessResult> {
  const { data: billing } = await input.supabase
    .from("billing_payments")
    .select("charge_amount_minor, charge_currency, status, metadata")
    .eq("subscription_id", input.subscriptionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const upgradeMeta = (billing?.metadata as { payment_type?: string } | null)?.payment_type;
  if (upgradeMeta === "upgrade") {
    return { ok: true, area: "membership_checkout", detail: "skipped_upgrade_row" };
  }

  const expectedMinor = Number(billing?.charge_amount_minor ?? 0);
  if (expectedMinor <= 0) {
    return { ok: false, area: "membership_checkout", message: "missing_billing_amount", retryable: false };
  }

  let payment;
  try {
    payment = await fetchRazorpayPayment(input.payId);
  } catch {
    return { ok: false, area: "membership_checkout", message: "gateway_unavailable", retryable: true };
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
      currency: (billing?.charge_currency as string) ?? "INR",
      orderId: input.orderId,
    },
  );
  if (!check.ok) {
    return { ok: false, area: "membership_checkout", message: check.message, retryable: false };
  }

  const captureAt = razorpayPaymentCaptureAnchorIso(payment);
  const { error } = await input.supabase.rpc("confirm_razorpay_subscription_for_user", {
    p_user_id: input.userId,
    p_subscription_id: input.subscriptionId,
    p_provider_payment_id: input.payId,
    p_provider_subscription_id: input.orderId,
    p_capture_at: captureAt,
  });
  if (error) {
    return { ok: false, area: "membership_checkout", message: error.message, retryable: true };
  }
  return { ok: true, area: "membership_checkout" };
}

async function verifyAndConfirmUpgrade(input: {
  supabase: SupabaseClient;
  upgradePaymentId: string;
  userId: string;
  orderId: string;
  payId: string;
}): Promise<WebhookProcessResult> {
  const { data: billing } = await input.supabase
    .from("billing_payments")
    .select("status, charge_amount_minor, provider_subscription_id, user_id")
    .eq("id", input.upgradePaymentId)
    .maybeSingle();
  if (!billing || billing.user_id !== input.userId) {
    return { ok: false, area: "membership_upgrade", message: "ownership_mismatch", retryable: false };
  }
  if (billing.status !== "pending" && billing.status !== "succeeded") {
    return { ok: true, area: "membership_upgrade", detail: `billing_${billing.status}` };
  }

  const expectedOrder = billing.provider_subscription_id ?? input.orderId;
  const expectedMinor = Number(billing.charge_amount_minor ?? 0);
  if (expectedMinor <= 0 || !expectedOrder.startsWith("order_")) {
    return { ok: false, area: "membership_upgrade", message: "invalid_upgrade_billing", retryable: false };
  }

  let payment;
  try {
    payment = await fetchRazorpayPayment(input.payId);
  } catch {
    return { ok: false, area: "membership_upgrade", message: "gateway_unavailable", retryable: true };
  }

  const check = assertCapturedPayment(
    {
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      orderId: payment.order_id ?? null,
      captured: payment.captured,
    },
    { amountMinor: expectedMinor, currency: "INR", orderId: expectedOrder },
  );
  if (!check.ok) {
    return { ok: false, area: "membership_upgrade", message: check.message, retryable: false };
  }

  const captureAt = razorpayPaymentCaptureAnchorIso(payment);
  const { error } = await input.supabase.rpc("confirm_razorpay_upgrade_for_user", {
    p_user_id: input.userId,
    p_upgrade_payment_id: input.upgradePaymentId,
    p_provider_payment_id: input.payId,
    p_capture_at: captureAt,
  });
  if (error) {
    return { ok: false, area: "membership_upgrade", message: error.message, retryable: true };
  }
  return { ok: true, area: "membership_upgrade" };
}

export async function processRazorpayWebhookEnvelope(input: {
  supabase: SupabaseClient;
  eventType: string;
  envelope: RazorpayWebhookEnvelope;
}): Promise<WebhookProcessResult> {
  const { eventType, envelope, supabase } = input;

  if (shouldProcessGstoreWebhookEvent(eventType, envelope)) {
    const refs = extractGstoreWebhookRefs(envelope);
    if (eventType === "payment.failed") {
      await supabase.rpc("fulfill_gstore_order_from_webhook", {
        p_provider_order_id: refs.rzpOrderId ?? "",
        p_provider_payment_id: refs.rzpPaymentId ?? "",
        p_gstore_order_id: refs.gstoreOrderId,
        p_gstore_payment_id: refs.gstorePaymentId,
        p_outcome: "failed",
      });
      return { ok: true, area: "gstore" };
    }
    if (RAZORPAY_PAYMENT_CAPTURE_EVENTS.has(eventType)) {
      if (!refs.captured && refs.status !== "captured") {
        return { ok: true, area: "gstore", detail: "not_captured" };
      }
      await supabase.rpc("fulfill_gstore_order_from_webhook", {
        p_provider_order_id: refs.rzpOrderId ?? "",
        p_provider_payment_id: refs.rzpPaymentId ?? "",
        p_gstore_order_id: refs.gstoreOrderId,
        p_gstore_payment_id: refs.gstorePaymentId,
        p_outcome: "success",
      });
      if (refs.gstoreOrderId) {
        const { schedulePaidGstoreOrderPostPaymentEffects } =
          await import("../shipping/gstorePaymentShipmentSchedule.server.ts");
        schedulePaidGstoreOrderPostPaymentEffects(refs.gstoreOrderId);
      }
      return { ok: true, area: "gstore" };
    }
  }

  const subRefs = extractSubscriptionWebhookRefs(envelope);
  const payId = normalizeRazorpayPaymentId(subRefs.rzpPaymentId);
  const orderOrSubId = subRefs.rzpSubscriptionId;

  if (eventType === "payment.authorized" && isMembershipCommerceWebhook(envelope) && payId) {
    if (subRefs.checkout === "membership_upgrade" && subRefs.upgradePaymentId) {
      await supabase
        .from("billing_payments")
        .update({ provider_payment_id: payId })
        .eq("id", subRefs.upgradePaymentId)
        .eq("status", "pending");
    } else if (subRefs.internalSubscriptionId) {
      await supabase
        .from("billing_payments")
        .update({ provider_payment_id: payId })
        .eq("subscription_id", subRefs.internalSubscriptionId)
        .eq("status", "pending");
    }
    return { ok: true, area: "payment_authorized", detail: "recorded_only" };
  }

  if (eventType === "payment.failed" && isMembershipCommerceWebhook(envelope)) {
    const failureReason =
      typeof subRefs.failureDetail === "string" && subRefs.failureDetail.trim().length > 0
        ? subRefs.failureDetail.trim().slice(0, 500)
        : "Razorpay payment.failed";
    if (subRefs.checkout === "membership_upgrade" && subRefs.upgradePaymentId) {
      await supabase
        .from("billing_payments")
        .update({
          status: "failed",
          failure_reason: failureReason,
          ...(payId ? { provider_payment_id: payId } : {}),
        })
        .eq("id", subRefs.upgradePaymentId)
        .in("status", ["pending"]);
    } else if (subRefs.internalSubscriptionId) {
      await supabase
        .from("billing_payments")
        .update({
          status: "failed",
          failure_reason: failureReason,
          ...(payId ? { provider_payment_id: payId } : {}),
        })
        .eq("subscription_id", subRefs.internalSubscriptionId)
        .in("status", ["pending"]);
      await supabase.rpc("release_membership_checkout_attempt", {
        p_subscription_id: subRefs.internalSubscriptionId,
        p_reason: failureReason,
      });
    }
    return { ok: true, area: "payment_failed" };
  }

  if (!RAZORPAY_PAYMENT_CAPTURE_EVENTS.has(eventType)) {
    return { ok: true, area: "ignored", detail: eventType };
  }

  if (subRefs.checkout === "membership_upgrade") {
    const orderId = orderOrSubId?.startsWith("order_") ? orderOrSubId : null;
    let upgradePaymentId = subRefs.upgradePaymentId;
    if (!upgradePaymentId && orderId) {
      const { data: billingByOrder } = await supabase
        .from("billing_payments")
        .select("id")
        .eq("provider_subscription_id", orderId)
        .eq("metadata->>payment_type", "upgrade")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      upgradePaymentId = billingByOrder?.id ?? null;
    }
    if (!payId || !upgradePaymentId) {
      return { ok: true, area: "membership_upgrade", detail: "missing_refs" };
    }
    const { data: billing } = await supabase
      .from("billing_payments")
      .select("user_id")
      .eq("id", upgradePaymentId)
      .maybeSingle();
    if (!billing?.user_id) {
      return { ok: false, area: "membership_upgrade", message: "billing_not_found", retryable: false };
    }
    return verifyAndConfirmUpgrade({
      supabase,
      upgradePaymentId,
      userId: billing.user_id,
      orderId: orderId ?? "",
      payId,
    });
  }

  if (
    subRefs.checkout === "membership" ||
    isMembershipOrderWebhook(envelope) ||
    (subRefs.internalSubscriptionId && orderOrSubId?.startsWith("order_"))
  ) {
    const orderId = orderOrSubId?.startsWith("order_") ? orderOrSubId : null;
    if (!payId || !orderId) {
      return { ok: true, area: "membership_checkout", detail: "missing_order_or_pay" };
    }
    if (isRecurringRazorpaySubscriptionRef(orderOrSubId)) {
      return { ok: true, area: "membership_checkout", detail: "routed_to_subscription_handler" };
    }
    const sub = await loadMembershipSubscription({
      supabase,
      internalSubscriptionId: subRefs.internalSubscriptionId,
      orderOrSubId: orderId,
    });
    if (!sub) {
      return { ok: false, area: "membership_checkout", message: "subscription_not_found", retryable: false };
    }
    return verifyAndConfirmMembershipOrder({
      supabase,
      userId: sub.user_id,
      subscriptionId: sub.id,
      orderId,
      payId,
    });
  }

  const recurring =
    isMembershipSubscriptionPaymentWebhook(envelope) &&
    isRecurringRazorpaySubscriptionRef(orderOrSubId);
  if (
    recurring &&
    orderOrSubId &&
    (RAZORPAY_SUBSCRIPTION_EVENTS.has(eventType) || RAZORPAY_PAYMENT_CAPTURE_EVENTS.has(eventType))
  ) {
    const { error } = await supabase.rpc("apply_razorpay_subscription_event", {
      p_event_type: RAZORPAY_SUBSCRIPTION_EVENTS.has(eventType) ? eventType : "subscription.charged",
      p_provider_subscription_id: orderOrSubId,
      p_provider_payment_id: payId,
      p_internal_subscription_id: subRefs.internalSubscriptionId,
      p_period_key: null,
    });
    if (error) {
      return { ok: false, area: "recurring_subscription", message: error.message, retryable: true };
    }
    return { ok: true, area: "recurring_subscription" };
  }

  return { ok: true, area: "no_op" };
}