/**
 * Pure Cashfree order/payment status mapping (unit-testable).
 * Status strings are official Cashfree PG values.
 */

import type { PaymentStatus } from "./types.ts";
import { cashfreeRupeesToPaise } from "./cashfreeIds.ts";

export type CashfreeOrderSnapshot = {
  order_id?: string;
  order_status?: string;
  order_amount?: number;
  order_currency?: string;
  payment_session_id?: string;
};

export type CashfreePaymentSnapshot = {
  cf_payment_id?: string | number;
  payment_status?: string;
  payment_amount?: number;
  payment_currency?: string;
  payment_message?: string;
};

const PAID_ORDER = new Set(["PAID"]);
const FAILED_PAYMENT = new Set(["FAILED", "USER_DROPPED", "CANCELLED", "VOID"]);
const SUCCESS_PAYMENT = new Set(["SUCCESS"]);
const PENDING_PAYMENT = new Set(["PENDING", "NOT_ATTEMPTED", "FLAGGED"]);
const AUTHORIZED_PAYMENT = new Set(["AUTHORIZED"]);

export function mapCashfreeOrderStatus(raw: string | undefined): PaymentStatus {
  const status = (raw ?? "").toUpperCase();
  if (status === "PAID") return "paid";
  if (status === "EXPIRED") return "expired";
  if (status === "TERMINATED") return "cancelled";
  if (status === "ACTIVE") return "pending";
  return "pending";
}

export function mapCashfreePaymentStatus(raw: string | undefined): PaymentStatus {
  const status = (raw ?? "").toUpperCase();
  if (SUCCESS_PAYMENT.has(status)) return "paid";
  if (AUTHORIZED_PAYMENT.has(status)) return "authorized";
  if (FAILED_PAYMENT.has(status)) return "failed";
  if (PENDING_PAYMENT.has(status)) return "pending";
  return "pending";
}

export function isCashfreePaymentCaptured(payment: CashfreePaymentSnapshot | null): boolean {
  if (!payment) return false;
  return SUCCESS_PAYMENT.has((payment.payment_status ?? "").toUpperCase());
}

export function isCashfreePaymentAuthorized(payment: CashfreePaymentSnapshot | null): boolean {
  if (!payment) return false;
  return AUTHORIZED_PAYMENT.has((payment.payment_status ?? "").toUpperCase());
}

/** One-time Gstore / manual membership: SUCCESS required. AUTHORIZED is not captured. */
export function cashfreeReadyForCaptureFulfillment(
  order: CashfreeOrderSnapshot | null,
  payment: CashfreePaymentSnapshot | null,
): boolean {
  if (!order || !payment) return false;
  if (!PAID_ORDER.has((order.order_status ?? "").toUpperCase())) return false;
  return isCashfreePaymentCaptured(payment);
}

/**
 * Recurring mandate first charge: SUCCESS qualifies. AUTHORIZED alone does not
 * allocate credits until Cashfree reports SUCCESS / PAID.
 */
export function cashfreeReadyForMembershipActivation(
  order: CashfreeOrderSnapshot | null,
  payment: CashfreePaymentSnapshot | null,
): boolean {
  return cashfreeReadyForCaptureFulfillment(order, payment);
}

export function pickSuccessfulCashfreePayment(
  payments: CashfreePaymentSnapshot[],
  expectedAmountRupees: number,
): CashfreePaymentSnapshot | null {
  const success = payments.filter((p) => isCashfreePaymentCaptured(p));
  if (success.length === 0) return null;
  const exact = success.find(
    (p) => typeof p.payment_amount === "number" && p.payment_amount === expectedAmountRupees,
  );
  return exact ?? success[0] ?? null;
}

export function cashfreeAmountMatchesPaise(
  payment: CashfreePaymentSnapshot | null,
  expectedMinor: number,
): boolean {
  if (!payment || typeof payment.payment_amount !== "number") return false;
  return cashfreeRupeesToPaise(payment.payment_amount) === expectedMinor;
}

export type CashfreeReconcileDecision =
  | { action: "activate"; paymentId: string }
  | { action: "fail"; reason: string }
  | { action: "wait" };

export function decideCashfreeReconcile(input: {
  order: CashfreeOrderSnapshot | null;
  payments: CashfreePaymentSnapshot[];
  expectedAmountMinor: number;
}): CashfreeReconcileDecision {
  if (!input.order) return { action: "wait" };
  const expectedRupees = input.expectedAmountMinor / 100;
  const success = pickSuccessfulCashfreePayment(input.payments, expectedRupees);
  if (cashfreeReadyForMembershipActivation(input.order, success)) {
    const paymentId = success?.cf_payment_id != null ? String(success.cf_payment_id) : "";
    if (!paymentId) return { action: "wait" };
    return { action: "activate", paymentId };
  }
  const latest = input.payments[0];
  const latestStatus = mapCashfreePaymentStatus(latest?.payment_status);
  if (latestStatus === "failed" || mapCashfreeOrderStatus(input.order.order_status) === "expired") {
    return {
      action: "fail",
      reason: latest?.payment_message || input.order.order_status || "payment_failed",
    };
  }
  return { action: "wait" };
}
