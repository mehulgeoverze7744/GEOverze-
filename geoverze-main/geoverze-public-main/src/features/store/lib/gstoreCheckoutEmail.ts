/**
 * Guest + signed-in Gstore checkout contact email normalization and resolution.
 * Used at order create (Zod) and at Resend send time (authoritative read).
 */

import { z } from "zod";

const CONTROL_AND_ZERO_WIDTH =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200D\u2060\uFEFF]/g;

/** Trim only; strip control / zero-width chars that often break delivery. */
export function normalizeCheckoutEmail(raw: string | null | undefined): string {
  if (raw == null) return "";
  return String(raw).replace(CONTROL_AND_ZERO_WIDTH, "").trim();
}

const COMMON_PROVIDER_LABELS = [
  "gmail",
  "googlemail",
  "hotmail",
  "outlook",
  "yahoo",
  "icloud",
  "proton",
  "protonmail",
  "live",
] as const;

/** Detect likely TLD typos (e.g. gmail.con → gmail.com). */
export function suggestCheckoutEmailTypoFix(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1).toLowerCase();
  if (!domain.endsWith(".con")) return null;
  const root = domain.slice(0, -4);
  for (const label of COMMON_PROVIDER_LABELS) {
    if (root === label || root.startsWith(`${label}.`) || root.endsWith(`.${label}`)) {
      return `${local}@${root}.com`;
    }
  }
  return null;
}

/** Same practical rule as checkout UI; max length per RFC 5321. */
export function isValidCheckoutEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  if (suggestCheckoutEmailTypoFix(email)) return false;
  return true;
}

export const checkoutCustomerEmailSchema = z
  .string()
  .transform((value) => normalizeCheckoutEmail(value))
  .superRefine((value, ctx) => {
    const typo = suggestCheckoutEmailTypoFix(value);
    if (typo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Check your email domain — did you mean ${typo}?`,
      });
      return;
    }
    if (!isValidCheckoutEmail(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid email address",
      });
    }
  });

export type GstoreOrderRecipientInput = {
  customer_email: string | null | undefined;
  user_id: string | null | undefined;
  /** Set only for signed-in orders when resolving send-time fallback. */
  authenticatedUserEmail?: string | null | undefined;
};

export type GstoreOrderRecipientResolution =
  | {
      ok: true;
      email: string;
      isGuest: boolean;
      source: "order_contact" | "auth_fallback";
    }
  | {
      ok: false;
      isGuest: boolean;
      reason: "missing_guest_email" | "invalid_guest_email" | "missing_order_email" | "invalid_order_email";
    };

/**
 * Signed-in: order contact email first; auth email only if order contact is missing/invalid.
 * Guest: order contact email only — never auth.users.
 */
export function resolveGstoreOrderConfirmationRecipient(
  input: GstoreOrderRecipientInput,
): GstoreOrderRecipientResolution {
  const isGuest = input.user_id == null || input.user_id === "";
  const orderEmail = normalizeCheckoutEmail(input.customer_email);

  if (orderEmail && isValidCheckoutEmail(orderEmail)) {
    return { ok: true, email: orderEmail, isGuest, source: "order_contact" };
  }

  if (!isGuest) {
    const authEmail = normalizeCheckoutEmail(input.authenticatedUserEmail);
    if (authEmail && isValidCheckoutEmail(authEmail)) {
      return { ok: true, email: authEmail, isGuest: false, source: "auth_fallback" };
    }
    if (orderEmail) {
      return { ok: false, isGuest: false, reason: "invalid_order_email" };
    }
    return { ok: false, isGuest: false, reason: "missing_order_email" };
  }

  if (orderEmail) {
    return { ok: false, isGuest: true, reason: "invalid_guest_email" };
  }
  return { ok: false, isGuest: true, reason: "missing_guest_email" };
}

export function buildGstoreOrderConfirmationLinks(input: {
  origin: string;
  orderId: string;
  orderNumber: string;
  guestToken: string | null | undefined;
  isGuest: boolean;
}): { primaryUrl: string; guestLookupNote: string | null } {
  const origin = input.origin.replace(/\/$/, "");
  if (input.isGuest && input.guestToken) {
    const params = new URLSearchParams({
      order_id: input.orderId,
      order_number: input.orderNumber,
      guest_token: input.guestToken,
    });
    return {
      primaryUrl: `${origin}/geostore/order-confirmation?${params.toString()}`,
      guestLookupNote:
        `Save your order token for lookup: ${input.guestToken}\n` +
        `Order lookup: ${origin}/geostore/order-lookup`,
    };
  }
  return {
    primaryUrl: `${origin}/geostore/orders`,
    guestLookupNote: null,
  };
}

export function gstoreOrderConfirmationResendIdempotencyKey(
  orderId: string,
  sendAttempt = 0,
): string {
  if (sendAttempt <= 0) return `gstore-order-email-${orderId}`;
  return `gstore-order-email-${orderId}-a${sendAttempt}`;
}

export function classifyResendSendFailure(input: {
  httpStatus: number;
  body: string;
}): { permanent: boolean; summary: string } {
  const summary = `Resend ${input.httpStatus}: ${input.body.slice(0, 240)}`;
  const lower = input.body.toLowerCase();
  const permanent =
    input.httpStatus === 422 &&
    (lower.includes("suppressed") ||
      lower.includes("suppress") ||
      lower.includes("hard bounce") ||
      lower.includes("bounced"));
  return { permanent, summary };
}