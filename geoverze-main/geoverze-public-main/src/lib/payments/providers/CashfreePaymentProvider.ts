/**
 * CashfreePaymentProvider — primary GVRZE payment gateway (sandbox).
 * Server-side only. Checkout uses payment_session_id with the official JS SDK.
 */

import type { PaymentProviderInterface } from "../PaymentProviderInterface";
import type {
  CountryCode,
  CurrencyCode,
  PaymentMethodType,
  ProviderCapabilities,
  CreateOneTimePaymentIntent,
  OneTimePaymentResult,
  CreateSubscriptionIntent,
  SubscriptionResult,
  PaymentVerification,
  VerificationResult,
  RefundRequest,
  RefundResult,
  WebhookEvent,
  WebhookResult,
  PaymentReference,
  GatewayPaymentSnapshot,
} from "../types";
import { verifyCashfreeWebhookSignature } from "../cashfreeCrypto";
import {
  createCashfreeOrder,
  createCashfreeRefund,
  createCashfreeSubscription,
  fetchCashfreeOrder,
  fetchCashfreePaymentsForOrder,
  sandboxCustomerPhone,
} from "../cashfreeClient.server";
import {
  getCashfreeEnvironmentName,
  getCashfreeSecretKey,
  isCashfreeServerConfigured,
} from "../cashfreeEnv";
import {
  cashfreeOrderId,
  cashfreeRefundId,
  cashfreeSubscriptionId,
  paiseToCashfreeRupees,
} from "../cashfreeIds";
import {
  cashfreeWebhookOutcome,
  extractCashfreeWebhookRefs,
  parseCashfreeWebhookEnvelope,
} from "../cashfreeWebhookLogic";
import {
  isCashfreePaymentAuthorized,
  isCashfreePaymentCaptured,
  mapCashfreeOrderStatus,
  mapCashfreePaymentStatus,
} from "../cashfreeReconcileLogic";

export class CashfreePaymentProvider implements PaymentProviderInterface {
  readonly id = "cashfree" as const;
  readonly name = "Cashfree";

  isConfigured(): boolean {
    return isCashfreeServerConfigured();
  }

  getProviderCapabilities(): ProviderCapabilities {
    return {
      supportsOneTimePayments: true,
      supportsSubscriptions: true,
      supportsRefunds: true,
      supportsPartialRefunds: true,
      supportsWebhooks: true,
      supportsMultiCurrency: false,
      supportsInternationalCards: true,
      supportedCountries: ["IN"],
      supportedCurrencies: ["INR"],
      supportedPaymentMethods: this.getSupportedPaymentMethods("IN"),
    };
  }

  getSupportedPaymentMethods(country: CountryCode): PaymentMethodType[] {
    if (country === "IN") return ["card", "upi", "netbanking", "wallet"];
    return ["card"];
  }

  getSupportedCurrencies(): CurrencyCode[] {
    return ["INR"];
  }

  async createOneTimePayment(intent: CreateOneTimePaymentIntent): Promise<OneTimePaymentResult> {
    if (!this.isConfigured()) {
      throw new Error("Cashfree is not configured. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY.");
    }
    const merchantOrderId = cashfreeOrderId(intent.orderId);
    const order = await createCashfreeOrder({
      orderId: merchantOrderId,
      amountRupees: paiseToCashfreeRupees(intent.amountMinor),
      currency: intent.currency,
      customer: {
        id: intent.paymentId,
        name: intent.customer.name,
        email: intent.customer.email,
        phone: sandboxCustomerPhone(intent.customer.phone),
      },
      tags: {
        order_id: intent.orderId,
        payment_id: intent.paymentId,
        order_number: intent.orderNumber,
        purpose: intent.purpose,
        checkout: intent.purpose === "GSTORE_ORDER" ? "gstore" : "membership",
      },
      idempotencyKey: intent.idempotencyKey,
    });
    const sessionId = order.payment_session_id ?? "";
    if (!sessionId) {
      throw new Error("Cashfree did not return a payment_session_id.");
    }
    return {
      providerOrderId: order.order_id ?? merchantOrderId,
      providerPublishableKey: "",
      checkoutOptions: {
        paymentSessionId: sessionId,
        mode: getCashfreeEnvironmentName(),
        order_id: order.order_id ?? merchantOrderId,
      },
      amountMinor: intent.amountMinor,
      currency: intent.currency,
      isMock: false,
    };
  }

  async createSubscription(intent: CreateSubscriptionIntent): Promise<SubscriptionResult> {
    if (!this.isConfigured()) {
      throw new Error("Cashfree is not configured.");
    }
    const internalId = intent.subscriptionId ?? intent.idempotencyKey;
    const subscriptionId = cashfreeSubscriptionId(internalId);
    const amountMinor = Number(intent.providerOptions?.["amountMinor"] ?? 0);
    if (amountMinor <= 0) {
      throw new Error("Cashfree subscription requires a server-side amount.");
    }
    const created = await createCashfreeSubscription({
      subscriptionId,
      customer: {
        id: internalId.replace(/-/g, "").slice(0, 50),
        name: intent.customer.name,
        email: intent.customer.email,
        phone: sandboxCustomerPhone(intent.customer.phone),
      },
      plan: {
        type: "PERIODIC",
        amountRupees: paiseToCashfreeRupees(amountMinor),
        intervalType: intent.billingInterval === "annual" ? "YEAR" : "MONTH",
        intervals: 1,
        maxCycles: intent.billingInterval === "annual" ? 10 : 120,
        planName: `gvrze_${intent.planTier}_${intent.billingInterval}`,
      },
      idempotencyKey: intent.idempotencyKey,
    });
    return {
      subscriptionId: intent.subscriptionId ?? "",
      providerSubscriptionId: created.subscription_id ?? subscriptionId,
      providerPublishableKey: "",
      checkoutOptions: {
        paymentSessionId: created.subscription_session_id ?? "",
        mode: getCashfreeEnvironmentName(),
        subscription_id: created.subscription_id ?? subscriptionId,
        billing_path: "automatic",
      },
      amountMinor,
      currency: intent.currency,
      isMock: false,
    };
  }

  async verifyPayment(verification: PaymentVerification): Promise<VerificationResult> {
    const order = await fetchCashfreeOrder(verification.providerOrderId);
    const payments = await fetchCashfreePaymentsForOrder(verification.providerOrderId);
    const success = payments.find((p) => isCashfreePaymentCaptured(p));
    if (mapCashfreeOrderStatus(order.order_status) === "paid" && success) {
      return { success: true, verified: true, outcome: "success" };
    }
    const failed = payments.find((p) => mapCashfreePaymentStatus(p.payment_status) === "failed");
    if (failed) {
      return {
        success: false,
        verified: false,
        outcome: "failed",
        message: failed.payment_message || "Cashfree payment failed.",
      };
    }
    return {
      success: false,
      verified: false,
      outcome: "failed",
      message: `Cashfree order is ${order.order_status ?? "unknown"}. Membership is not activated until payment succeeds.`,
    };
  }

  async cancelPayment(_reference: PaymentReference): Promise<void> {
    return;
  }

  async refundPayment(refund: RefundRequest): Promise<RefundResult> {
    const orderId = refund.idempotencyKey.startsWith("gvrzo")
      ? refund.idempotencyKey
      : refund.providerPaymentId;
    const created = await createCashfreeRefund({
      orderId,
      refundId: cashfreeRefundId(refund.idempotencyKey),
      amountRupees: refund.amountMinor / 100,
      note: refund.reason,
      idempotencyKey: refund.idempotencyKey,
    });
    const raw = (created.refund_status ?? "PENDING").toUpperCase();
    return {
      refundId: created.refund_id ?? created.cf_refund_id ?? refund.idempotencyKey,
      amountMinor: refund.amountMinor,
      status: raw === "SUCCESS" ? "processed" : raw === "FAILED" || raw === "CANCELLED" ? "failed" : "pending",
    };
  }

  async fetchPaymentStatus(reference: PaymentReference): Promise<GatewayPaymentSnapshot> {
    const orderId = reference.providerOrderId ?? "";
    if (!orderId) {
      return {
        provider: "cashfree",
        providerOrderId: null,
        providerPaymentId: reference.providerPaymentId ?? null,
        providerSubscriptionId: reference.providerSubscriptionId ?? null,
        rawStatus: "missing_order",
        status: "pending",
        amountMinor: null,
        currency: null,
        captured: false,
        authorized: false,
        failed: false,
        pending: true,
        failureReason: "Missing Cashfree order id.",
      };
    }
    const order = await fetchCashfreeOrder(orderId);
    const payments = await fetchCashfreePaymentsForOrder(orderId);
    const payment = payments[0] ?? null;
    const mapped = payment
      ? mapCashfreePaymentStatus(payment.payment_status)
      : mapCashfreeOrderStatus(order.order_status);
    return {
      provider: "cashfree",
      providerOrderId: order.order_id ?? orderId,
      providerPaymentId: payment?.cf_payment_id != null ? String(payment.cf_payment_id) : null,
      providerSubscriptionId: reference.providerSubscriptionId ?? null,
      rawStatus: payment?.payment_status ?? order.order_status ?? "UNKNOWN",
      status: mapped,
      amountMinor: typeof payment?.payment_amount === "number" ? Math.round(payment.payment_amount * 100) : null,
      currency: "INR",
      captured: isCashfreePaymentCaptured(payment),
      authorized: isCashfreePaymentAuthorized(payment),
      failed: mapped === "failed" || mapped === "expired" || mapped === "cancelled",
      pending: mapped === "pending" || mapped === "authorized",
      failureReason: payment?.payment_message ?? null,
    };
  }

  verifyWebhookSignature(
    payload: string,
    signature: string,
    extra?: { timestamp?: string; headers?: Record<string, string> },
  ): boolean {
    return verifyCashfreeWebhookSignature({
      clientSecret: getCashfreeSecretKey(),
      rawBody: payload,
      signature,
      timestamp: extra?.timestamp ?? extra?.headers?.["x-webhook-timestamp"] ?? "",
    });
  }

  async processWebhook(event: WebhookEvent): Promise<WebhookResult> {
    const envelope = parseCashfreeWebhookEnvelope(event.rawBody);
    if (!envelope) return { processed: false, event: "unknown" };
    const refs = extractCashfreeWebhookRefs(envelope);
    const outcome = cashfreeWebhookOutcome(refs.eventType);
    return {
      processed: outcome !== "ignored",
      event: refs.eventType,
      ...(refs.gstoreOrderId ? { orderId: refs.gstoreOrderId } : {}),
      outcome,
    };
  }
}

export const cashfreePaymentProvider = new CashfreePaymentProvider();
