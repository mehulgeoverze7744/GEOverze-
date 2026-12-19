/**
 * Node webhook handler for POST /api/webhooks/razorpay.
 * Mirrors supabase/functions/razorpay-webhook so local `npm run dev`
 * can receive Razorpay TEST webhooks without deploying Edge Functions.
 *
 * Production should still use the Edge Function URL unless this app
 * origin is registered in the Razorpay dashboard.
 */

import { createClient } from "@supabase/supabase-js";

import { hmacSha256Hex, verifyRazorpayWebhookSignature } from "./razorpayCrypto";
import {
  extractGstoreWebhookRefs,
  extractSubscriptionWebhookRefs,
  isMembershipCommerceWebhook,
  isMembershipOrderWebhook,
  RAZORPAY_GSTORE_EVENTS,
  RAZORPAY_SUBSCRIPTION_EVENTS,
  resolveRazorpayWebhookEventId,
  shouldSkipProcessedWebhook,
  type RazorpayWebhookEnvelope,
} from "./razorpayWebhookLogic";
import { normalizeRazorpayPaymentId } from "./membershipRazorpayReconcileLogic";
import { getRazorpayWebhookSecret } from "./razorpayServer";

function serviceClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) {
    throw new Error("Supabase service role is not configured for webhooks.");
  }
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

export async function handleRazorpayWebhookRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const webhookSecret = getRazorpayWebhookSecret();
  if (!webhookSecret) {
    console.error("[razorpay-webhook] RAZORPAY_WEBHOOK_SECRET is not set");
    return new Response("Webhook not configured", { status: 500 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (
    !verifyRazorpayWebhookSignature({
      webhookSecret,
      rawBody,
      signature,
    })
  ) {
    console.warn("[razorpay-webhook] invalid signature");
    return new Response("Invalid signature", { status: 400 });
  }

  let envelope: RazorpayWebhookEnvelope & { id?: string };
  try {
    envelope = JSON.parse(rawBody) as RazorpayWebhookEnvelope & { id?: string };
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const eventType = envelope.event ?? "unknown";
  const eventId = resolveRazorpayWebhookEventId({
    envelopeId: envelope.id,
    eventType,
    rawBodyHash: hmacSha256Hex("id", rawBody),
  });
  const supabase = serviceClient();

  const { data: claim, error: claimError } = await supabase.rpc("claim_payment_webhook_event", {
    p_razorpay_event_id: eventId,
    p_event_type: eventType,
    p_payload: envelope,
  });
  if (claimError) {
    console.error("[razorpay-webhook] claim failed:", claimError.message);
    return new Response("Webhook claim failed", { status: 500 });
  }
  const claimed = claim as { id?: string; duplicate?: boolean; processed?: boolean } | null;
  if (shouldSkipProcessedWebhook(claimed)) {
    return new Response("OK — duplicate", { status: 200 });
  }

  try {
    if (RAZORPAY_GSTORE_EVENTS.has(eventType) && !isMembershipCommerceWebhook(envelope)) {
      const refs = extractGstoreWebhookRefs(envelope);
      const outcome = eventType === "payment.failed" ? "failed" : "success";
      await supabase.rpc("fulfill_gstore_order_from_webhook", {
        p_provider_order_id: refs.rzpOrderId ?? "",
        p_provider_payment_id: refs.rzpPaymentId ?? "",
        p_gstore_order_id: refs.gstoreOrderId,
        p_gstore_payment_id: refs.gstorePaymentId,
        p_outcome: outcome,
      });
      if (outcome === "success" && refs.gstoreOrderId) {
        const { schedulePaidGstoreOrderNotifications } =
          await import("@/lib/notifications/commerceNotifications.server");
        schedulePaidGstoreOrderNotifications(refs.gstoreOrderId);
      }
    }

    const subRefs = extractSubscriptionWebhookRefs(envelope);
    const rzpSub = subRefs.rzpSubscriptionId;
    if (subRefs.checkout === "membership_upgrade") {
      if (eventType === "payment.captured" || eventType === "order.paid") {
        const payId = normalizeRazorpayPaymentId(subRefs.rzpPaymentId);
        const orderId =
          subRefs.rzpSubscriptionId?.startsWith("order_") ? subRefs.rzpSubscriptionId : null;
        let upgradePaymentId = subRefs.upgradePaymentId;
        if (!upgradePaymentId && orderId) {
          const { data: billingByOrder } = await supabase
            .from("billing_payments")
            .select("id")
            .eq("provider_subscription_id", orderId)
            .eq("metadata->>payment_type", "upgrade")
            .eq("status", "pending")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          upgradePaymentId = billingByOrder?.id ?? null;
        }
        if (payId && upgradePaymentId) {
          const { data: billing } = await supabase
            .from("billing_payments")
            .select("user_id, status, charge_amount_minor, provider_subscription_id")
            .eq("id", upgradePaymentId)
            .maybeSingle();
          if (billing?.status === "pending" && billing.user_id) {
            const { fetchRazorpayPayment } = await import("./razorpayServer");
            const { assertCapturedPayment } = await import("./razorpayCrypto");
            try {
              const payment = await fetchRazorpayPayment(payId);
              const expectedOrder = billing.provider_subscription_id ?? orderId ?? "";
              const check = assertCapturedPayment(
                {
                  status: payment.status,
                  amount: payment.amount,
                  currency: payment.currency,
                  orderId: payment.order_id ?? null,
                  captured: payment.captured,
                },
                {
                  amountMinor: Number(billing.charge_amount_minor ?? 0),
                  currency: "INR",
                  orderId: expectedOrder.startsWith("order_") ? expectedOrder : undefined,
                },
              );
              if (check.ok) {
                const { razorpayPaymentCaptureAnchorIso } = await import("./razorpayCaptureTime");
                const captureAt = razorpayPaymentCaptureAnchorIso(payment);
                await supabase.rpc("confirm_razorpay_upgrade_for_user", {
                  p_user_id: billing.user_id,
                  p_upgrade_payment_id: upgradePaymentId,
                  p_provider_payment_id: payId,
                  p_capture_at: captureAt,
                });
              }
            } catch (webhookUpgradeErr) {
              console.warn(
                "[razorpay-webhook] upgrade reconcile skipped:",
                webhookUpgradeErr instanceof Error ? webhookUpgradeErr.message : "unknown",
              );
            }
          }
        }
      }
    } else if (
      rzpSub &&
      (RAZORPAY_SUBSCRIPTION_EVENTS.has(eventType) ||
        eventType === "payment.captured" ||
        eventType === "order.paid")
    ) {
      await supabase.rpc("apply_razorpay_subscription_event", {
        p_event_type: RAZORPAY_SUBSCRIPTION_EVENTS.has(eventType)
          ? eventType
          : "subscription.charged",
        p_provider_subscription_id: rzpSub,
        p_provider_payment_id: subRefs.rzpPaymentId,
        p_internal_subscription_id: subRefs.internalSubscriptionId,
        p_period_key: null,
      });
      if (
        subRefs.internalSubscriptionId ||
        rzpSub
      ) {
        const { scheduleMembershipEmailFromVerifiedEvent } =
          await import("@/lib/notifications/membershipEmails.server");
        scheduleMembershipEmailFromVerifiedEvent({
          providerEvent: eventType,
          subscriptionId: subRefs.internalSubscriptionId,
          providerSubscriptionId: rzpSub,
          providerPaymentId: subRefs.rzpPaymentId,
          checkout: subRefs.checkout,
          failureDetail: subRefs.failureDetail,
        });
      }
    }

    if (
      eventType === "payment.failed" &&
      (isMembershipOrderWebhook(envelope) || subRefs.rzpSubscriptionId || subRefs.internalSubscriptionId)
    ) {
      if (subRefs.internalSubscriptionId) {
        const failureReason =
          typeof subRefs.failureDetail === "string" && subRefs.failureDetail.trim().length > 0
            ? subRefs.failureDetail.trim().slice(0, 500)
            : "Razorpay payment.failed";
        const payId = normalizeRazorpayPaymentId(subRefs.rzpPaymentId);
        const patch: { status: string; failure_reason: string; provider_payment_id?: string } = {
          status: "failed",
          failure_reason: failureReason,
        };
        if (payId) patch.provider_payment_id = payId;
        await supabase
          .from("billing_payments")
          .update(patch)
          .eq("subscription_id", subRefs.internalSubscriptionId)
          .in("status", ["pending", "created"]);
        await supabase.rpc("release_membership_checkout_attempt", {
          p_subscription_id: subRefs.internalSubscriptionId,
          p_reason: failureReason,
        });
      }
      const { scheduleMembershipEmailFromVerifiedEvent } =
        await import("@/lib/notifications/membershipEmails.server");
      scheduleMembershipEmailFromVerifiedEvent({
        providerEvent: "payment.failed",
        subscriptionId: subRefs.internalSubscriptionId,
        providerSubscriptionId: subRefs.rzpSubscriptionId,
        providerPaymentId: subRefs.rzpPaymentId,
        checkout: subRefs.checkout,
        failureDetail: subRefs.failureDetail,
      });
    }

    if (claimed?.id) {
      await supabase.rpc("mark_payment_webhook_event", {
        p_id: claimed.id,
        p_processed: true,
        p_error: null,
      });
    }
    return new Response("OK", { status: 200 });
  } catch (err) {
    console.error("[razorpay-webhook] processing error:", err);
    if (claimed?.id) {
      await supabase.rpc("mark_payment_webhook_event", {
        p_id: claimed.id,
        p_processed: false,
        p_error: err instanceof Error ? err.message : "unknown",
      });
    }
    return new Response("Webhook processing failed", { status: 500 });
  }
}
