/**
 * Optional bridge: Supabase Edge razorpay-webhook → app Resend delivery.
 * Set MEMBERSHIP_WEBHOOK_EMAIL_SECRET on the app and the Edge function.
 */

import {
  scheduleMembershipEmailFromVerifiedEvent,
  type MembershipVerifiedEmailEvent,
} from "@/lib/notifications/membershipEmails.server";

function readSecret(): string {
  return (process.env["MEMBERSHIP_WEBHOOK_EMAIL_SECRET"] ?? "").trim();
}

export async function handleMembershipWebhookEmailRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  const configured = readSecret();
  if (!configured) {
    return new Response("Not configured", { status: 503 });
  }
  const provided = (request.headers.get("x-gvrze-membership-email-secret") ?? "").trim();
  if (!provided || provided !== configured) {
    return new Response("Unauthorized", { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const payload = body as Partial<MembershipVerifiedEmailEvent>;
  if (!payload.providerEvent || (!payload.subscriptionId && !payload.providerSubscriptionId)) {
    return new Response("Invalid payload", { status: 400 });
  }

  scheduleMembershipEmailFromVerifiedEvent({
    providerEvent: payload.providerEvent,
    subscriptionId: payload.subscriptionId,
    providerSubscriptionId: payload.providerSubscriptionId,
    providerPaymentId: payload.providerPaymentId,
    checkout: payload.checkout,
    failureDetail: payload.failureDetail,
  });

  return new Response("OK", { status: 200 });
}