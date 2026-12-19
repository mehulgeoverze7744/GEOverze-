/**
 * Node webhook handler for POST /api/webhooks/razorpay.
 * Production: https://gvrze.com/api/webhooks/razorpay
 */

import { createClient } from "@supabase/supabase-js";

import { hmacSha256Hex, verifyRazorpayWebhookSignature } from "./razorpayCrypto";
import {
  extractGstoreWebhookRefs,
  extractSubscriptionWebhookRefs,
  resolveRazorpayWebhookEventId,
  shouldSkipProcessedWebhook,
  type RazorpayWebhookEnvelope,
} from "./razorpayWebhookLogic";
import { normalizeRazorpayPaymentId } from "./membershipRazorpayReconcileLogic";
import { getRazorpayWebhookSecret } from "./razorpayServer";
import { processRazorpayWebhookEnvelope } from "./razorpayWebhookProcessor.server";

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
  if (!signature.trim()) {
    return new Response("Missing signature", { status: 400 });
  }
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

  const subRefs = extractSubscriptionWebhookRefs(envelope);
  const gstoreRefs = extractGstoreWebhookRefs(envelope);
  const payId =
    normalizeRazorpayPaymentId(subRefs.rzpPaymentId) ??
    normalizeRazorpayPaymentId(gstoreRefs.rzpPaymentId);
  const orderId =
    subRefs.rzpSubscriptionId?.startsWith("order_")
      ? subRefs.rzpSubscriptionId
      : gstoreRefs.rzpOrderId;

  if (claimed?.id) {
    const { error: patchErr } = await supabase.rpc("patch_payment_webhook_event_context", {
      p_id: claimed.id,
      p_provider_payment_id: payId,
      p_provider_order_id: orderId,
    });
    if (patchErr) {
      console.warn("[razorpay-webhook] context patch skipped:", patchErr.message);
    }
  }

  try {
    const result = await processRazorpayWebhookEnvelope({
      supabase,
      eventType,
      envelope,
    });

    if (!result.ok && result.retryable !== false) {
      throw new Error(`${result.area}: ${result.message}`);
    }

    if (
      result.ok &&
      (result.area === "membership_checkout" ||
        result.area === "membership_upgrade" ||
        result.area === "recurring_subscription" ||
        eventType === "payment.failed")
    ) {
      const { scheduleMembershipEmailFromVerifiedEvent } =
        await import("@/lib/notifications/membershipEmails.server");
      scheduleMembershipEmailFromVerifiedEvent({
        providerEvent: eventType,
        subscriptionId: subRefs.internalSubscriptionId,
        providerSubscriptionId: subRefs.rzpSubscriptionId,
        providerPaymentId: subRefs.rzpPaymentId,
        checkout: subRefs.checkout,
        failureDetail: subRefs.failureDetail,
      });
    }

    if (claimed?.id) {
      const ack = result.ok || result.retryable === false;
      await supabase.rpc("mark_payment_webhook_event", {
        p_id: claimed.id,
        p_processed: ack,
        p_error: result.ok ? null : result.message,
      });
    }

    if (!result.ok && result.retryable === false) {
      console.warn("[razorpay-webhook] rejected:", result.area, result.message);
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