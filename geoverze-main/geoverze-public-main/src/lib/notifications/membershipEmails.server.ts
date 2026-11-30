/**
 * Provider-verified membership transactional emails.
 * Always called after webhook/signature verification — never from checkout UI.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import {
  COMMERCE_NOTICE_MAX_ATTEMPTS,
  deliverCommerceNotice,
  sendResendEmail,
} from "./commerceNotificationLedger.server.ts";
import {
  canRetryMembershipEmail,
  classifyMembershipEmailEvent,
  membershipEmailIdempotencyKey,
  MEMBERSHIP_SUCCESS_EMAIL_KINDS,
  type MembershipEmailKind,
} from "./membershipEmailEvents.ts";
import {
  formatMembershipCharge,
  membershipBenefitsForTier,
  membershipPlanDisplayName,
  renderMembershipEmail,
  type MembershipEmailPayload,
} from "./membershipEmailTemplates.ts";

export type MembershipVerifiedEmailEvent = {
  providerEvent: string;
  subscriptionId?: string | null;
  providerSubscriptionId?: string | null;
  providerPaymentId?: string | null;
  checkout?: string | null;
  failureDetail?: string | null;
};

type SubscriptionRow = {
  id: string;
  user_id: string;
  plan_tier: string;
  billing_interval: string;
  status: string;
  started_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancelled_at: string | null;
  cancel_at_period_end: boolean | null;
  provider_name: string | null;
  provider_subscription_id: string | null;
};

type PaymentRow = {
  provider_payment_id: string | null;
  charge_amount_minor: number | null;
  charge_currency: string | null;
  status: string | null;
  created_at: string | null;
};

type NoticeRow = {
  kind: string;
  source_id: string;
  payment_id: string | null;
  status: string;
};

function serviceClient(): SupabaseClient | null {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) return null;
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

function siteOrigin(): string {
  return (
    process.env["PUBLIC_SITE_URL"] ??
    process.env["VITE_PUBLIC_SITE_URL"] ??
    "https://gvrze.com"
  ).replace(/\/$/, "");
}

function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

async function loadSubscription(
  client: SupabaseClient,
  event: MembershipVerifiedEmailEvent,
): Promise<SubscriptionRow | null> {
  if (event.subscriptionId) {
    const { data, error } = await client
      .from("user_subscriptions")
      .select(
        "id, user_id, plan_tier, billing_interval, status, started_at, current_period_start, current_period_end, cancelled_at, cancel_at_period_end, provider_name, provider_subscription_id",
      )
      .eq("id", event.subscriptionId)
      .maybeSingle();
    if (!error && data) return data as SubscriptionRow;
  }
  if (event.providerPaymentId) {
    const paymentId = event.providerPaymentId;
    const uuidLike =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paymentId);
    const payQuery = uuidLike
      ? client
          .from("billing_payments")
          .select("subscription_id")
          .eq("id", paymentId)
          .maybeSingle()
      : client
          .from("billing_payments")
          .select("subscription_id")
          .eq("provider_payment_id", paymentId)
          .maybeSingle();
    const { data: pay } = await payQuery;
    if (pay?.subscription_id) {
      return loadSubscription(client, { subscriptionId: String(pay.subscription_id) });
    }
  }
  if (event.providerSubscriptionId) {
    const { data, error } = await client
      .from("user_subscriptions")
      .select(
        "id, user_id, plan_tier, billing_interval, status, started_at, current_period_start, current_period_end, cancelled_at, cancel_at_period_end, provider_name, provider_subscription_id",
      )
      .eq("provider_subscription_id", event.providerSubscriptionId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!error && data) return data as SubscriptionRow;
  }
  return null;
}

async function loadNotices(client: SupabaseClient, subscriptionId: string): Promise<NoticeRow[]> {
  const { data, error } = await client
    .from("commerce_notifications")
    .select("kind, source_id, payment_id, status")
    .eq("channel", "email")
    .or(`subscription_id.eq.${subscriptionId},source_id.eq.${subscriptionId}`);
  if (!error && data) return data as NoticeRow[];
  const fallback = await client
    .from("commerce_notifications")
    .select("kind, source_id, payment_id, status")
    .eq("channel", "email")
    .eq("source_id", subscriptionId);
  return (fallback.data as NoticeRow[] | null) ?? [];
}

async function loadPayment(
  client: SupabaseClient,
  subscriptionId: string,
  providerPaymentId: string | null,
): Promise<PaymentRow | null> {
  if (providerPaymentId) {
    const uuidLike =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(providerPaymentId);
    if (uuidLike) {
      const { data: byId } = await client
        .from("billing_payments")
        .select("provider_payment_id, charge_amount_minor, charge_currency, status, created_at")
        .eq("id", providerPaymentId)
        .maybeSingle();
      if (byId) return byId as PaymentRow;
    }
    const { data } = await client
      .from("billing_payments")
      .select("provider_payment_id, charge_amount_minor, charge_currency, status, created_at")
      .eq("subscription_id", subscriptionId)
      .eq("provider_payment_id", providerPaymentId)
      .maybeSingle();
    if (data) return data as PaymentRow;
  }
  const { data } = await client
    .from("billing_payments")
    .select("provider_payment_id, charge_amount_minor, charge_currency, status, created_at")
    .eq("subscription_id", subscriptionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as PaymentRow | null) ?? null;
}

function customerNameFromUser(user: {
  email?: string;
  user_metadata?: Record<string, unknown>;
} | null): string {
  const meta = user?.user_metadata ?? {};
  const candidates = [meta["full_name"], meta["name"], meta["display_name"]];
  for (const value of candidates) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  const email = user?.email ?? "";
  const local = email.split("@")[0];
  return local || "GVRZE member";
}

function billingPeriodLabel(sub: SubscriptionRow): string | null {
  const start = formatDate(sub.current_period_start);
  const end = formatDate(sub.current_period_end);
  if (start && end) return `${start} – ${end}`;
  return end;
}

export async function dispatchMembershipEmailFromVerifiedEvent(
  event: MembershipVerifiedEmailEvent,
): Promise<"sent" | "skipped" | "unavailable"> {
  const client = serviceClient();
  if (!client) return "unavailable";

  const sub = await loadSubscription(client, event);
  if (!sub) {
    console.warn("[membership-emails] subscription not found for verified event", event.providerEvent);
    return "skipped";
  }

  const notices = (await loadNotices(client, sub.id)).filter(
    (row) => row.status === "sent" || row.status === "delivered" || row.status === "skipped",
  );
  const activationRow = notices.find((row) => row.kind === "membership_activation" || row.kind === "subscription");
  const decision = classifyMembershipEmailEvent({
    providerEvent: event.providerEvent,
    planTier: sub.plan_tier,
    subscriptionStatus: sub.status,
    subscriptionId: sub.id,
    checkout: event.checkout,
    providerPaymentId: event.providerPaymentId,
    activationNotice: activationRow
      ? { paymentId: activationRow.payment_id }
      : null,
    upgradeNoticeExists: notices.some((row) => row.kind === "membership_upgrade"),
    cancellationNoticeExists: notices.some((row) => row.kind === "membership_cancelled"),
  });
  if (decision.action === "skip") return "skipped";

  const payment = await loadPayment(client, sub.id, event.providerPaymentId ?? null);
  if (MEMBERSHIP_SUCCESS_EMAIL_KINDS.has(decision.kind)) {
    const payStatus = String(payment?.status ?? "").trim().toLowerCase();
    if (payStatus && payStatus !== "succeeded") {
      return "skipped";
    }
  }
  const amountMinor = Number(payment?.charge_amount_minor ?? NaN);
  const currency = String(payment?.charge_currency ?? "INR");
  const origin = siteOrigin();

  const { data: userData } = await client.auth.admin.getUserById(sub.user_id);
  const user = userData?.user ?? null;
  const email = user?.email ?? "";
  if (!email) {
    console.warn("[membership-emails] no recipient email for", sub.id);
    return "skipped";
  }

  const { data: profile } = await client
    .from("profiles")
    .select("display_name, username")
    .eq("id", sub.user_id)
    .maybeSingle();

  const customerName =
    (typeof profile?.display_name === "string" && profile.display_name.trim()) ||
    (typeof profile?.username === "string" && profile.username.trim()) ||
    customerNameFromUser(user);

  const effectiveCancel =
    formatDate(sub.cancelled_at) ??
    (sub.cancel_at_period_end ? formatDate(sub.current_period_end) : null);

  const payload: MembershipEmailPayload = {
    kind: decision.kind,
    customerName,
    planName: membershipPlanDisplayName(sub.plan_tier),
    planTier: sub.plan_tier,
    billingInterval: sub.billing_interval,
    amountLabel: formatMembershipCharge(Number.isFinite(amountMinor) ? amountMinor : null, currency),
    currency,
    paymentId: event.providerPaymentId ?? payment?.provider_payment_id ?? null,
    subscriptionId: sub.id,
    activationDate: formatDate(sub.started_at) ?? formatDate(new Date().toISOString()),
    paymentDate: formatDate(payment?.created_at) ?? formatDate(new Date().toISOString()),
    billingPeriod: billingPeriodLabel(sub),
    nextBillingDate: formatDate(sub.current_period_end),
    subscriptionStatus: sub.status,
    benefits: membershipBenefitsForTier(sub.plan_tier),
    dashboardUrl: `${origin}/dashboard`,
    billingUrl: `${origin}/billing`,
    effectiveCancelDate: effectiveCancel,
    remainingAccessUntil: formatDate(sub.current_period_end) ?? effectiveCancel,
    failureDetail: event.failureDetail ?? null,
  };

  const rendered = renderMembershipEmail(payload);
  const delivery = await deliverCommerceNotice(
    client,
    decision.kind,
    decision.sourceId,
    "email",
    () =>
      sendResendEmail({
        to: email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        idempotencyKey: membershipEmailIdempotencyKey(decision.kind, decision.sourceId),
      }),
    {
      userId: sub.user_id,
      subscriptionId: sub.id,
      paymentId: payload.paymentId,
      recipientEmail: email,
      templateType: decision.kind,
      metadata: {
        provider_event: event.providerEvent,
        plan_tier: sub.plan_tier,
        billing_interval: sub.billing_interval,
        amount_minor: Number.isFinite(amountMinor) ? amountMinor : null,
        currency,
        provider_subscription_id: sub.provider_subscription_id,
      },
    },
  );
  if (delivery === "duplicate") return "skipped";
  if (delivery === "unavailable") return "unavailable";
  return "sent";
}

/** Fire-and-forget. Webhook ACK must not wait on Resend. */
export function scheduleMembershipEmailFromVerifiedEvent(event: MembershipVerifiedEmailEvent): void {
  void dispatchMembershipEmailFromVerifiedEvent(event);
}

export async function retryMembershipEmailById(noticeId: string): Promise<"retried" | "skipped" | "unavailable"> {
  const client = serviceClient();
  if (!client) return "unavailable";
  const { data: row, error } = await client
    .from("commerce_notifications")
    .select("id, kind, source_id, channel, status, attempt_count, subscription_id, payment_id, template_type")
    .eq("id", noticeId)
    .maybeSingle();
  if (error || !row) return "unavailable";
  if (row.channel !== "email") return "skipped";
  if (
    !canRetryMembershipEmail({
      status: String(row.status),
      attemptCount: Number(row.attempt_count ?? 0),
      maxAttempts: COMMERCE_NOTICE_MAX_ATTEMPTS,
    })
  ) {
    return "skipped";
  }
  const kind = String(row.kind) as MembershipEmailKind;
  const outcome = await dispatchMembershipEmailFromVerifiedEvent({
    providerEvent:
      kind === "membership_upgrade"
        ? "membership.upgrade"
        : kind === "membership_renewal"
          ? "subscription.charged"
          : kind === "membership_payment_failed"
            ? "payment.failed"
            : kind === "membership_cancelled"
              ? "subscription.cancelled"
              : "subscription.activated",
    subscriptionId: row.subscription_id ?? row.source_id,
    providerPaymentId: row.payment_id,
  });
  return outcome === "sent" ? "retried" : outcome;
}

/** Backward-compatible wrapper used by older call sites. */
export function schedulePaidSubscriptionNotifications(subscriptionId: string): void {
  scheduleMembershipEmailFromVerifiedEvent({
    providerEvent: "subscription.activated",
    subscriptionId,
  });
}
