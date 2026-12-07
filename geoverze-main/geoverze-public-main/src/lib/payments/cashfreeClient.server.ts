/**
 * Cashfree PG HTTP client — official documented endpoints only.
 *
 * Base: https://sandbox.cashfree.com/pg  (forced until live approval)
 * Auth: x-client-id / x-client-secret
 * Version: x-api-version (CASHFREE_API_VERSION, default 2025-01-01)
 *
 * Endpoints used (Cashfree PG API reference):
 *   POST /orders
 *   GET  /orders/{order_id}
 *   GET  /orders/{order_id}/payments
 *   POST /orders/{order_id}/refunds
 *   GET  /orders/{order_id}/refunds/{refund_id}
 *   POST /subscriptions
 *   GET  /subscriptions/{subscription_id}
 *   POST /subscriptions/{subscription_id}/manage
 *
 * This file is SERVER-ONLY.
 */

import "@tanstack/react-start/server-only";

import {
  getCashfreeApiVersion,
  getCashfreeAppId,
  getCashfreePgBaseUrl,
  getCashfreeSecretKey,
  isCashfreeServerConfigured,
} from "./cashfreeEnv";
import type { CashfreeOrderSnapshot, CashfreePaymentSnapshot } from "./cashfreeReconcileLogic";

export class CashfreeApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: string,
  ) {
    super(message);
    this.name = "CashfreeApiError";
  }
}

type CashfreeJson = Record<string, unknown>;

async function cashfreeRequest<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  idempotencyKey?: string,
): Promise<T> {
  if (!isCashfreeServerConfigured()) {
    throw new Error("Cashfree is not configured. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY.");
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-client-id": getCashfreeAppId(),
    "x-client-secret": getCashfreeSecretKey(),
    "x-api-version": getCashfreeApiVersion(),
  };
  if (idempotencyKey) headers["x-idempotency-key"] = idempotencyKey.slice(0, 64);

  const res = await fetch(`${getCashfreePgBaseUrl()}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new CashfreeApiError(`Cashfree API error (${res.status}): ${text}`, res.status, text);
  }
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

export type CashfreeCreateOrderInput = {
  orderId: string;
  amountRupees: number;
  currency?: string;
  customer: { id: string; name?: string; email?: string; phone: string };
  returnUrl?: string;
  notifyUrl?: string;
  tags?: Record<string, string>;
  idempotencyKey: string;
};

export type CashfreeOrderEntity = CashfreeOrderSnapshot & {
  payment_session_id?: string;
  cf_order_id?: string | number;
};

export async function createCashfreeOrder(
  input: CashfreeCreateOrderInput,
): Promise<CashfreeOrderEntity> {
  const payload: CashfreeJson = {
    order_id: input.orderId,
    order_amount: input.amountRupees,
    order_currency: input.currency ?? "INR",
    customer_details: {
      customer_id: input.customer.id.slice(0, 50),
      customer_phone: input.customer.phone,
      ...(input.customer.name ? { customer_name: input.customer.name } : {}),
      ...(input.customer.email ? { customer_email: input.customer.email } : {}),
    },
    order_meta: {
      ...(input.returnUrl ? { return_url: input.returnUrl } : {}),
      ...(input.notifyUrl ? { notify_url: input.notifyUrl } : {}),
    },
    ...(input.tags ? { order_tags: input.tags } : {}),
  };
  return cashfreeRequest<CashfreeOrderEntity>("POST", "/orders", payload, input.idempotencyKey);
}

export async function fetchCashfreeOrder(orderId: string): Promise<CashfreeOrderEntity> {
  return cashfreeRequest<CashfreeOrderEntity>("GET", `/orders/${encodeURIComponent(orderId)}`);
}

export async function fetchCashfreePaymentsForOrder(
  orderId: string,
): Promise<CashfreePaymentSnapshot[]> {
  const data = await cashfreeRequest<CashfreePaymentSnapshot[] | { data?: CashfreePaymentSnapshot[] }>(
    "GET",
    `/orders/${encodeURIComponent(orderId)}/payments`,
  );
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

export type CashfreeRefundEntity = {
  refund_id?: string;
  cf_refund_id?: string;
  refund_amount?: number;
  refund_status?: string;
};

export async function createCashfreeRefund(input: {
  orderId: string;
  refundId: string;
  amountRupees: number;
  note?: string;
  idempotencyKey: string;
}): Promise<CashfreeRefundEntity> {
  return cashfreeRequest<CashfreeRefundEntity>(
    "POST",
    `/orders/${encodeURIComponent(input.orderId)}/refunds`,
    {
      refund_id: input.refundId,
      refund_amount: input.amountRupees,
      ...(input.note ? { refund_note: input.note } : {}),
    },
    input.idempotencyKey,
  );
}

export async function fetchCashfreeRefund(orderId: string, refundId: string): Promise<CashfreeRefundEntity> {
  return cashfreeRequest<CashfreeRefundEntity>(
    "GET",
    `/orders/${encodeURIComponent(orderId)}/refunds/${encodeURIComponent(refundId)}`,
  );
}

export type CashfreeSubscriptionEntity = {
  subscription_id?: string;
  subscription_session_id?: string;
  subscription_status?: string;
  authorization_details?: { authorization_status?: string };
  plan_details?: { plan_amount?: number };
};

export async function createCashfreeSubscription(input: {
  subscriptionId: string;
  customer: { id: string; name?: string; email?: string; phone: string };
  plan: {
    type: "PERIODIC" | "ON_DEMAND";
    amountRupees: number;
    intervalType: "DAY" | "WEEK" | "MONTH" | "YEAR";
    intervals: number;
    maxCycles: number;
    planName: string;
  };
  returnUrl?: string;
  notifyUrl?: string;
  idempotencyKey: string;
}): Promise<CashfreeSubscriptionEntity> {
  const payload: CashfreeJson = {
    subscription_id: input.subscriptionId,
    customer_details: {
      customer_id: input.customer.id.slice(0, 50),
      customer_phone: input.customer.phone,
      ...(input.customer.name ? { customer_name: input.customer.name } : {}),
      ...(input.customer.email ? { customer_email: input.customer.email } : {}),
    },
    plan_details: {
      plan_name: input.plan.planName.slice(0, 50),
      plan_type: input.plan.type,
      plan_amount: input.plan.amountRupees,
      plan_max_amount: input.plan.amountRupees,
      plan_max_cycles: input.plan.maxCycles,
      plan_intervals: input.plan.intervals,
      plan_interval_type: input.plan.intervalType,
    },
    authorization_details: {
      authorization_amount: input.plan.amountRupees,
      authorization_amount_refund: false,
      payment_methods: ["upi", "card"],
    },
    subscription_meta: {
      ...(input.returnUrl ? { return_url: input.returnUrl } : {}),
      ...(input.notifyUrl ? { notification_channel: ["EMAIL"] } : {}),
    },
  };
  return cashfreeRequest<CashfreeSubscriptionEntity>(
    "POST",
    "/subscriptions",
    payload,
    input.idempotencyKey,
  );
}

export async function fetchCashfreeSubscription(
  subscriptionId: string,
): Promise<CashfreeSubscriptionEntity> {
  return cashfreeRequest<CashfreeSubscriptionEntity>(
    "GET",
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
  );
}

export async function manageCashfreeSubscription(input: {
  subscriptionId: string;
  action: "CANCEL" | "PAUSE" | "ACTIVATE";
}): Promise<CashfreeSubscriptionEntity> {
  return cashfreeRequest<CashfreeSubscriptionEntity>(
    "POST",
    `/subscriptions/${encodeURIComponent(input.subscriptionId)}/manage`,
    {
      subscription_id: input.subscriptionId,
      action: input.action,
    },
  );
}

export function sandboxCustomerPhone(phone?: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length >= 10) return digits.slice(-10);
  return "9999999999";
}
