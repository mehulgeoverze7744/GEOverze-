/**
 * Node handler for POST /api/webhooks/cashfree.
 * Official signature: Base64(HMAC-SHA256(timestamp + rawBody, clientSecret)).
 * Duplicate events are claimed via claim_provider_webhook_event.
 */

import { createClient } from "@supabase/supabase-js";

import { hmacSha256Hex } from "./razorpayCrypto";
import { shouldSkipProcessedWebhook } from "./razorpayWebhookLogic";
import { getCashfreeSecretKey, isCashfreeServerConfigured } from "./cashfreeEnv";
import { verifyCashfreeWebhookSignature } from "./cashfreeCrypto";
import {
  CASHFREE_PAYMENT_FAILED_TYPES,
  CASHFREE_PAYMENT_SUCCESS_TYPES,
  CASHFREE_REFUND_TYPES,
  CASHFREE_SUBSCRIPTION_TYPES,
  extractCashfreeWebhookRefs,
  parseCashfreeWebhookEnvelope,
  resolveCashfreeWebhookEventId,
} from "./cashfreeWebhookLogic";

function serviceClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) {
    throw new Error("Supabase service role is not configured for webhooks.");
  }
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

function mapCashfreeMembershipEvent(eventType: string, paymentStatus?: string | null): string | null {
  if (CASHFREE_PAYMENT_SUCCESS_TYPES.has(eventType) || eventType === "SUBSCRIPTION_PAYMENT_SUCCESS") {
    return "subscription.charged";
  }
  if (eventType === "SUBSCRIPTION_AUTH_STATUS") return "subscription.authenticated";
  if (
    eventType === "SUBSCRIPTION_STATUS_CHANGED" ||
    eventType === "SUBSCRIPTION_STATUS_CHANGE"
  ) {
    const status = (paymentStatus ?? "").toUpperCase();
    if (status === "ACTIVE") return "subscription.activated";
    if (status === "CUSTOMER_CANCELLED" || status === "CANCELLED") return "subscription.cancelled";
    if (status === "EXPIRED" || status === "COMPLETED") return "subscription.completed";
    if (status === "ON_HOLD") return "subscription.halted";
    return null;
  }
  if (CASHFREE_PAYMENT_FAILED_TYPES.has(eventType) || eventType === "SUBSCRIPTION_PAYMENT_FAILED") {
    return "payment.failed";
  }
  return null;
}

export async function handleCashfreeWebhookRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  if (!isCashfreeServerConfigured()) {
    return new Response("Webhook not configured", { status: 500 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-webhook-signature") ?? "";
  const timestamp = request.headers.get("x-webhook-timestamp") ?? "";
  if (
    !verifyCashfreeWebhookSignature({
      clientSecret: getCashfreeSecretKey(),
      rawBody,
      signature,
      timestamp,
    })
  ) {
    console.warn("[cashfree-webhook] invalid signature");
    return new Response("Invalid signature", { status: 400 });
  }

  const envelope = parseCashfreeWebhookEnvelope(rawBody);
  if (!envelope) return new Response("Invalid JSON", { status: 400 });

  const refs = extractCashfreeWebhookRefs(envelope);
  const eventId = resolveCashfreeWebhookEventId({
    envelope,
    rawBodyHash: hmacSha256Hex("cf", rawBody),
  });
  const supabase = serviceClient();

  const { data: claim, error: claimError } = await supabase.rpc("claim_provider_webhook_event", {
    p_provider: "cashfree",
    p_provider_event_id: eventId,
    p_event_type: refs.eventType,
    p_payload: envelope,
  });
  if (claimError) {
    console.error("[cashfree-webhook] claim failed:", claimError.message);
    return new Response("Webhook claim failed", { status: 500 });
  }
  const claimed = claim as { id?: string; duplicate?: boolean; processed?: boolean } | null;
  if (shouldSkipProcessedWebhook(claimed)) {
    return new Response("OK — duplicate", { status: 200 });
  }

  try {
    const isMembership =
      refs.checkout === "membership" ||
      refs.checkout === "membership_upgrade" ||
      Boolean(refs.internalSubscriptionId) ||
      Boolean(refs.subscriptionId);

    if (
      refs.checkout !== "membership_upgrade" &&
      !isMembership &&
      (CASHFREE_PAYMENT_SUCCESS_TYPES.has(refs.eventType) ||
        CASHFREE_PAYMENT_FAILED_TYPES.has(refs.eventType) ||
        CASHFREE_REFUND_TYPES.has(refs.eventType))
    ) {
      const outcome = CASHFREE_PAYMENT_SUCCESS_TYPES.has(refs.eventType) ? "success" : "failed";
      await supabase.rpc("fulfill_gstore_order_from_webhook", {
        p_provider_order_id: refs.orderId ?? "",
        p_provider_payment_id: refs.paymentId ?? "",
        p_gstore_order_id: refs.gstoreOrderId,
        p_gstore_payment_id: refs.gstorePaymentId,
        p_outcome: outcome,
      });
      if (outcome === "success" && refs.gstoreOrderId) {
        const { schedulePaidGstoreOrderPostPaymentEffects } =
          await import("@/lib/shipping/gstorePaymentShipmentSchedule.server.ts");
        schedulePaidGstoreOrderPostPaymentEffects(refs.gstoreOrderId);
      }
    }

    if (isMembership && refs.checkout !== "membership_upgrade") {
      const mapped = mapCashfreeMembershipEvent(refs.eventType, refs.status ?? refs.paymentStatus);
      if (mapped && mapped !== "payment.failed") {
        await supabase.rpc("apply_razorpay_subscription_event", {
          p_event_type: mapped,
          p_provider_subscription_id: refs.subscriptionId ?? refs.orderId ?? "",
          p_provider_payment_id: refs.paymentId,
          p_internal_subscription_id: refs.internalSubscriptionId,
          p_period_key: null,
        });
        const { scheduleMembershipEmailFromVerifiedEvent } =
          await import("@/lib/notifications/membershipEmails.server");
        scheduleMembershipEmailFromVerifiedEvent({
          providerEvent: mapped,
          subscriptionId: refs.internalSubscriptionId,
          providerSubscriptionId: refs.subscriptionId ?? refs.orderId,
          providerPaymentId: refs.paymentId,
          checkout: refs.checkout,
        });
      }
      if (mapped === "payment.failed") {
        const { scheduleMembershipEmailFromVerifiedEvent } =
          await import("@/lib/notifications/membershipEmails.server");
        scheduleMembershipEmailFromVerifiedEvent({
          providerEvent: "payment.failed",
          subscriptionId: refs.internalSubscriptionId,
          providerSubscriptionId: refs.subscriptionId ?? refs.orderId,
          providerPaymentId: refs.paymentId,
          checkout: refs.checkout,
        });
      }
    }

    void CASHFREE_SUBSCRIPTION_TYPES;

    if (claimed?.id) {
      await supabase.rpc("mark_payment_webhook_event", {
        p_id: claimed.id,
        p_processed: true,
        p_error: null,
      });
    }
    return new Response("OK", { status: 200 });
  } catch (err) {
    console.error("[cashfree-webhook] processing error:", err);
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
