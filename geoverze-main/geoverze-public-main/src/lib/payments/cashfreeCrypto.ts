/**
 * Official Cashfree webhook signature verification.
 *
 * Algorithm (Cashfree PG docs):
 *   signedPayload     = x-webhook-timestamp + rawBody
 *   expectedSignature = Base64(HMAC-SHA256(signedPayload, clientSecret))
 *
 * Always use the exact raw body. Never parse/re-serialize before hashing.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyCashfreeWebhookSignature(input: {
  clientSecret: string;
  rawBody: string;
  signature: string;
  timestamp: string;
}): boolean {
  const secret = input.clientSecret.trim();
  const signature = input.signature.trim();
  const timestamp = input.timestamp.trim();
  if (!secret || !signature || !timestamp) return false;

  const signedPayload = `${timestamp}${input.rawBody}`;
  const expected = createHmac("sha256", secret).update(signedPayload).digest("base64");
  return timingSafeBase64Equal(expected, signature);
}

export function timingSafeBase64Equal(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length || a.length === 0) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  } catch {
    return false;
  }
}
