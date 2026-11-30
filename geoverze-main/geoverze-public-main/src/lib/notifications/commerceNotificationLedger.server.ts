/**
 * Shared commerce notification ledger (Resend / SMS) — server-only.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import { escapeHtmlForEmail, formatInrPaise } from "./commerceHtml.ts";
import type { MembershipEmailKind } from "./membershipEmailEvents.ts";

export { escapeHtmlForEmail, formatInrPaise };

export type CommerceNoticeKind =
  | "gstore_order"
  | "subscription"
  | "gstore_shipment_created"
  | "gstore_shipment_picked_up"
  | "gstore_shipment_in_transit"
  | "gstore_shipment_out_for_delivery"
  | "gstore_shipment_delivered"
  | "gstore_shipment_exception"
  | "gstore_order_cancelled"
  | "gstore_order_refunded"
  | MembershipEmailKind;

export type CommerceNoticeChannel = "email" | "sms";

export const COMMERCE_NOTICE_MAX_ATTEMPTS = 5;

type ClaimResult = "claimed" | "duplicate" | "unavailable";

type SendResult = {
  ok: boolean;
  error?: string;
  skipped?: string;
  providerMessageId?: string;
};

export type CommerceNoticeExtras = {
  userId?: string | null;
  subscriptionId?: string | null;
  paymentId?: string | null;
  recipientEmail?: string | null;
  templateType?: string | null;
  metadata?: Record<string, unknown> | null;
};

async function claimNotice(
  client: SupabaseClient,
  kind: CommerceNoticeKind,
  sourceId: string,
  channel: CommerceNoticeChannel,
  extras?: CommerceNoticeExtras,
): Promise<ClaimResult> {
  const base = {
    kind,
    source_id: sourceId,
    channel,
    status: "pending",
  };
  const withExtras = extras
    ? {
        ...base,
        user_id: extras.userId ?? null,
        subscription_id: extras.subscriptionId ?? null,
        payment_id: extras.paymentId ?? null,
        recipient_email: extras.recipientEmail ?? null,
        template_type: extras.templateType ?? null,
        metadata: extras.metadata ?? {},
        last_error: null,
      }
    : base;
  let { error } = await client.from("commerce_notifications").insert(withExtras);
  if (error?.code === "42703") {
    ({ error } = await client.from("commerce_notifications").insert(base));
  }
  if (!error) return "claimed";
  if (error.code === "23505") {
    const { data: existing } = await client
      .from("commerce_notifications")
      .select("status, attempt_count")
      .eq("kind", kind)
      .eq("source_id", sourceId)
      .eq("channel", channel)
      .maybeSingle();
    if (
      existing?.status === "failed" &&
      Number(existing.attempt_count ?? 0) < COMMERCE_NOTICE_MAX_ATTEMPTS
    ) {
      const { error: retryErr } = await client
        .from("commerce_notifications")
        .update({
          status: "pending",
          error: null,
          last_error: null,
          attempt_count: Number(existing.attempt_count ?? 0) + 1,
        })
        .eq("kind", kind)
        .eq("source_id", sourceId)
        .eq("channel", channel)
        .eq("status", "failed");
      if (!retryErr) return "claimed";
    }
    return "duplicate";
  }
  if (error.message?.includes("commerce_notifications") || error.code === "42P01") {
    console.warn("[commerce-notifications] table missing — apply migration 20261114180000.");
    return "unavailable";
  }
  console.error("[commerce-notifications] claim failed:", error.message);
  return "unavailable";
}

async function markNotice(
  client: SupabaseClient,
  kind: CommerceNoticeKind,
  sourceId: string,
  channel: CommerceNoticeChannel,
  status: "sent" | "failed" | "skipped",
  errorMessage?: string,
  providerMessageId?: string,
) {
  const fullPatch = {
    status,
    error: errorMessage ?? null,
    last_error: status === "failed" || status === "skipped" ? errorMessage ?? null : null,
    sent_at: status === "sent" ? new Date().toISOString() : null,
    provider_message_id: providerMessageId ?? null,
    provider_email_id: providerMessageId ?? null,
  };
  let { error } = await client
    .from("commerce_notifications")
    .update(fullPatch)
    .eq("kind", kind)
    .eq("source_id", sourceId)
    .eq("channel", channel);
  if (error?.code === "42703") {
    ({ error } = await client
      .from("commerce_notifications")
      .update({
        status,
        error: errorMessage ?? null,
        sent_at: status === "sent" ? new Date().toISOString() : null,
        provider_message_id: providerMessageId ?? null,
      })
      .eq("kind", kind)
      .eq("source_id", sourceId)
      .eq("channel", channel));
  }
  if (error) console.error("[commerce-notifications] mark failed:", error.message);
}

export async function sendResendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}): Promise<SendResult> {
  const apiKey = process.env["RESEND_API_KEY"] ?? "";
  const from = process.env["COMMERCE_EMAIL_FROM"] ?? "GVRZE <orders@gvrze.com>";
  if (!apiKey) return { ok: false, skipped: "RESEND_API_KEY is not set" };

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (input.idempotencyKey) {
    headers["Idempotency-Key"] = input.idempotencyKey.slice(0, 256);
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers,
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    return { ok: false, error: `Resend ${response.status}: ${body.slice(0, 240)}` };
  }
  const json = (await response.json().catch(() => null)) as { id?: string } | null;
  return { ok: true, providerMessageId: json?.id };
}

export async function deliverCommerceNotice(
  client: SupabaseClient,
  kind: CommerceNoticeKind,
  sourceId: string,
  channel: CommerceNoticeChannel,
  send: () => Promise<SendResult>,
  extras?: CommerceNoticeExtras,
) {
  const claim = await claimNotice(client, kind, sourceId, channel, extras);
  if (claim !== "claimed") return claim;
  try {
    const result = await send();
    if (result.skipped) {
      await markNotice(client, kind, sourceId, channel, "skipped", result.skipped);
      console.warn(`[commerce-notifications] ${kind}/${channel} skipped: ${result.skipped}`);
      return "claimed" as const;
    }
    if (!result.ok) {
      await markNotice(client, kind, sourceId, channel, "failed", result.error);
      console.error(`[commerce-notifications] ${kind}/${channel} failed:`, result.error);
      return "claimed" as const;
    }
    await markNotice(client, kind, sourceId, channel, "sent", undefined, result.providerMessageId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    await markNotice(client, kind, sourceId, channel, "failed", message);
    console.error(`[commerce-notifications] ${kind}/${channel} threw:`, message);
  }
  return "claimed" as const;
}

export async function retryFailedCommerceNotice(input: {
  client: SupabaseClient;
  kind: CommerceNoticeKind;
  sourceId: string;
  channel: CommerceNoticeChannel;
  send: () => Promise<SendResult>;
}): Promise<"retried" | "skipped"> {
  const { data: row } = await input.client
    .from("commerce_notifications")
    .select("status, attempt_count")
    .eq("kind", input.kind)
    .eq("source_id", input.sourceId)
    .eq("channel", input.channel)
    .maybeSingle();
  if (!row || row.status !== "failed") return "skipped";
  if (Number(row.attempt_count ?? 0) >= COMMERCE_NOTICE_MAX_ATTEMPTS) return "skipped";
  await deliverCommerceNotice(input.client, input.kind, input.sourceId, input.channel, input.send);
  return "retried";
}

export async function markCommerceNoticeDeliveryStatus(input: {
  client: SupabaseClient;
  providerEmailId: string;
  status: "delivered" | "bounced" | "failed";
  errorMessage?: string | null;
}): Promise<boolean> {
  const patch: Record<string, unknown> = {
    status: input.status,
  };
  if (input.status === "delivered") {
    patch.delivered_at = new Date().toISOString();
    patch.last_error = null;
  } else {
    patch.last_error = input.errorMessage ?? input.status;
    patch.error = input.errorMessage ?? input.status;
  }
  let { data, error } = await input.client
    .from("commerce_notifications")
    .update(patch)
    .eq("provider_email_id", input.providerEmailId)
    .in("status", ["pending", "sent", "delivered"])
    .select("id");
  if (!error && (!data || data.length === 0)) {
    ({ data, error } = await input.client
      .from("commerce_notifications")
      .update(patch)
      .eq("provider_message_id", input.providerEmailId)
      .in("status", ["pending", "sent", "delivered"])
      .select("id"));
  }
  if (error) {
    console.error("[commerce-notifications] delivery status update failed:", error.message);
    return false;
  }
  return Array.isArray(data) && data.length > 0;
}
