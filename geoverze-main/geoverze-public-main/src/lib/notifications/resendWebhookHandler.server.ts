/**
 * POST /api/webhooks/resend — delivery/bounce status for transactional emails.
 * Does not send mail. Signature is verified against the raw body.
 */

import { createClient } from "@supabase/supabase-js";

import { markCommerceNoticeDeliveryStatus } from "./commerceNotificationLedger.server.ts";
import {
  extractResendEmailId,
  extractResendFailureDetail,
  resolveResendDeliveryStatus,
  verifyResendWebhookSignature,
  type ResendWebhookEnvelope,
} from "./resendWebhookLogic.ts";

function serviceClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) {
    throw new Error("Supabase service role is not configured for webhooks.");
  }
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

export async function handleResendWebhookRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const secret = (process.env["RESEND_WEBHOOK_SECRET"] ?? "").trim();
  if (!secret) {
    return new Response("Webhook not configured", { status: 500 });
  }

  const rawBody = await request.text();
  if (
    !verifyResendWebhookSignature({
      secret,
      rawBody,
      svixId: request.headers.get("svix-id") ?? "",
      svixTimestamp: request.headers.get("svix-timestamp") ?? "",
      svixSignature: request.headers.get("svix-signature") ?? "",
    })
  ) {
    return new Response("Invalid signature", { status: 400 });
  }

  let envelope: ResendWebhookEnvelope;
  try {
    envelope = JSON.parse(rawBody) as ResendWebhookEnvelope;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const status = resolveResendDeliveryStatus(envelope.type ?? "");
  const emailId = extractResendEmailId(envelope);
  if (!status || !emailId) {
    return new Response("OK", { status: 200 });
  }

  const supabase = serviceClient();
  await markCommerceNoticeDeliveryStatus({
    client: supabase,
    providerEmailId: emailId,
    status,
    errorMessage: extractResendFailureDetail(envelope),
  });
  return new Response("OK", { status: 200 });
}
