/**
 * Official Cashfree PG webhook event identification.
 * Event `type` values below are documented Cashfree webhook types.
 * Unknown types are ignored (processed: false) — never invented.
 */

export const CASHFREE_PAYMENT_SUCCESS_TYPES = new Set([
  "PAYMENT_SUCCESS_WEBHOOK",
  "PAYMENT_SUCCESS",
]);

export const CASHFREE_PAYMENT_FAILED_TYPES = new Set([
  "PAYMENT_FAILED_WEBHOOK",
  "PAYMENT_FAILED",
  "PAYMENT_USER_DROPPED_WEBHOOK",
]);

export const CASHFREE_REFUND_TYPES = new Set([
  "REFUND_STATUS_WEBHOOK",
  "REFUND_STATUS",
]);

export const CASHFREE_SUBSCRIPTION_TYPES = new Set([
  "SUBSCRIPTION_STATUS_CHANGED",
  "SUBSCRIPTION_STATUS_CHANGE",
  "SUBSCRIPTION_AUTH_STATUS",
  "SUBSCRIPTION_PAYMENT_SUCCESS",
  "SUBSCRIPTION_PAYMENT_FAILED",
  "SUBSCRIPTION_PAYMENT_NOTIFICATION",
]);

export type CashfreeWebhookEnvelope = {
  type?: string;
  event_time?: string;
  data?: Record<string, unknown>;
};

export type CashfreeWebhookRefs = {
  eventType: string;
  eventId: string;
  orderId: string | null;
  paymentId: string | null;
  subscriptionId: string | null;
  gstoreOrderId: string | null;
  gstorePaymentId: string | null;
  internalSubscriptionId: string | null;
  checkout: string | null;
  amount: number | null;
  status: string | null;
  paymentStatus: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function tagsFrom(order: Record<string, unknown> | null): Record<string, string> {
  const tags = asRecord(order?.["order_tags"]) ?? asRecord(order?.["order_meta"]);
  if (!tags) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tags)) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

export function parseCashfreeWebhookEnvelope(rawBody: string): CashfreeWebhookEnvelope | null {
  try {
    return JSON.parse(rawBody) as CashfreeWebhookEnvelope;
  } catch {
    return null;
  }
}

export function resolveCashfreeWebhookEventId(input: {
  envelope: CashfreeWebhookEnvelope;
  rawBodyHash: string;
}): string {
  const data = asRecord(input.envelope.data);
  const payment = asRecord(data?.["payment"]);
  const order = asRecord(data?.["order"]);
  const subscription = asRecord(data?.["subscription"]);
  const cfPaymentId = asString(payment?.["cf_payment_id"]);
  const orderId = asString(order?.["order_id"]);
  const subId = asString(subscription?.["subscription_id"]);
  const type = asString(input.envelope.type) ?? "unknown";
  const eventTime = asString(input.envelope.event_time) ?? "";
  const unique = cfPaymentId || orderId || subId || input.rawBodyHash;
  return `cf:${type}:${unique}:${eventTime}`.slice(0, 200);
}

export function extractCashfreeWebhookRefs(
  envelope: CashfreeWebhookEnvelope,
): CashfreeWebhookRefs {
  const data = asRecord(envelope.data);
  const order = asRecord(data?.["order"]);
  const payment = asRecord(data?.["payment"]);
  const subscription = asRecord(data?.["subscription"]);
  const tags = tagsFrom(order);
  const eventType = asString(envelope.type) ?? "unknown";

  return {
    eventType,
    eventId: resolveCashfreeWebhookEventId({ envelope, rawBodyHash: "pending" }),
    orderId: asString(order?.["order_id"]),
    paymentId:
      asString(payment?.["cf_payment_id"]) ??
      (payment?.["cf_payment_id"] != null ? String(payment["cf_payment_id"]) : null),
    subscriptionId: asString(subscription?.["subscription_id"]),
    gstoreOrderId: asString(tags["gstore_order_id"]) ?? asString(tags["order_id"]),
    gstorePaymentId: asString(tags["gstore_payment_id"]) ?? asString(tags["payment_id"]),
    internalSubscriptionId: asString(tags["internal_subscription_id"]),
    checkout: asString(tags["checkout"]),
    amount: asNumber(payment?.["payment_amount"]) ?? asNumber(order?.["order_amount"]),
    status: asString(order?.["order_status"]),
    paymentStatus: asString(payment?.["payment_status"]),
  };
}

export function cashfreeWebhookOutcome(
  eventType: string,
): "paid" | "failed" | "refunded" | "cancelled" | "ignored" {
  if (CASHFREE_PAYMENT_SUCCESS_TYPES.has(eventType)) return "paid";
  if (eventType === "SUBSCRIPTION_PAYMENT_SUCCESS") return "paid";
  if (CASHFREE_PAYMENT_FAILED_TYPES.has(eventType)) return "failed";
  if (eventType === "SUBSCRIPTION_PAYMENT_FAILED") return "failed";
  if (CASHFREE_REFUND_TYPES.has(eventType)) return "refunded";
  if (eventType === "SUBSCRIPTION_STATUS_CHANGED" || eventType === "SUBSCRIPTION_STATUS_CHANGE") {
    return "ignored";
  }
  return "ignored";
}

export function isCashfreeMembershipCheckout(refs: CashfreeWebhookRefs): boolean {
  return (
    refs.checkout === "membership" ||
    refs.checkout === "membership_upgrade" ||
    Boolean(refs.internalSubscriptionId) ||
    Boolean(refs.subscriptionId)
  );
}
