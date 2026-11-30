/**
 * Pure Resend / Svix webhook helpers. No secrets inlined.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export type ResendWebhookEnvelope = {
  type?: string;
  data?: {
    email_id?: string;
    bounce?: { message?: string };
    error?: { message?: string };
  };
};

export function resolveResendDeliveryStatus(
  eventType: string,
): "delivered" | "bounced" | "failed" | null {
  switch (eventType) {
    case "email.delivered":
      return "delivered";
    case "email.bounced":
      return "bounced";
    case "email.failed":
    case "email.complained":
      return "failed";
    default:
      return null;
  }
}

export function extractResendEmailId(envelope: ResendWebhookEnvelope): string | null {
  const id = envelope.data?.email_id;
  return typeof id === "string" && id.trim() ? id.trim() : null;
}

export function extractResendFailureDetail(envelope: ResendWebhookEnvelope): string | null {
  const bounce = envelope.data?.bounce?.message;
  const error = envelope.data?.error?.message;
  const raw = typeof bounce === "string" ? bounce : typeof error === "string" ? error : null;
  if (!raw) return null;
  const trimmed = raw.trim().slice(0, 160);
  return trimmed || null;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length || left.length === 0) return false;
  try {
    return timingSafeEqual(left, right);
  } catch {
    return false;
  }
}

/**
 * Verifies a Resend (Svix) webhook using the raw body.
 * Secret may be `whsec_...` or raw base64.
 */
export function verifyResendWebhookSignature(input: {
  secret: string;
  rawBody: string;
  svixId: string;
  svixTimestamp: string;
  svixSignature: string;
  nowSeconds?: number;
}): boolean {
  const secret = input.secret.trim();
  const svixId = input.svixId.trim();
  const timestamp = input.svixTimestamp.trim();
  const signatures = input.svixSignature.trim();
  if (!secret || !svixId || !timestamp || !signatures || !input.rawBody) return false;

  const ts = Number(timestamp);
  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > 300) return false;

  const encoded = secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret;
  let key: Buffer;
  try {
    key = Buffer.from(encoded, "base64");
  } catch {
    return false;
  }
  if (key.length === 0) return false;

  const expected = createHmac("sha256", key)
    .update(`${svixId}.${timestamp}.${input.rawBody}`)
    .digest("base64");

  return signatures
    .split(" ")
    .map((part) => part.replace(/^v1,/i, "").trim())
    .filter(Boolean)
    .some((signature) => timingSafeEqualString(expected, signature));
}
