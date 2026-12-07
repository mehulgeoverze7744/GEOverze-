/**
 * RazorpayPaymentProvider — secondary GVRZE gateway.
 * Wraps the existing RazorpayAdapter so historical checkout, webhooks, and
 * records stay intact. Status fetch uses the existing Razorpay REST client.
 */

import { razorpayAdapter } from "./RazorpayAdapter";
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
  PaymentStatus,
} from "../types";

export class RazorpayPaymentProvider implements PaymentProviderInterface {
  readonly id = "razorpay" as const;
  readonly name = "Razorpay";

  isConfigured(): boolean {
    return razorpayAdapter.isConfigured();
  }

  getProviderCapabilities(): ProviderCapabilities {
    return razorpayAdapter.getProviderCapabilities();
  }

  getSupportedPaymentMethods(country: CountryCode): PaymentMethodType[] {
    return razorpayAdapter.getSupportedPaymentMethods(country);
  }

  getSupportedCurrencies(): CurrencyCode[] {
    return razorpayAdapter.getSupportedCurrencies();
  }

  createOneTimePayment(intent: CreateOneTimePaymentIntent): Promise<OneTimePaymentResult> {
    return razorpayAdapter.createOneTimePayment(intent);
  }

  createSubscription(intent: CreateSubscriptionIntent): Promise<SubscriptionResult> {
    return razorpayAdapter.createSubscription(intent);
  }

  verifyPayment(verification: PaymentVerification): Promise<VerificationResult> {
    return razorpayAdapter.verifyPayment(verification);
  }

  cancelPayment(reference: PaymentReference): Promise<void> {
    return razorpayAdapter.cancelPayment(reference);
  }

  refundPayment(refund: RefundRequest): Promise<RefundResult> {
    return razorpayAdapter.refundPayment(refund);
  }

  async fetchPaymentStatus(reference: PaymentReference): Promise<GatewayPaymentSnapshot> {
    const rzp = await import("../razorpayServer");
    const paymentId = reference.providerPaymentId ?? "";
    const orderId = reference.providerOrderId ?? "";
    const subId = reference.providerSubscriptionId ?? "";

    if (paymentId.startsWith("pay_")) {
      const payment = await rzp.fetchRazorpayPayment(paymentId);
      const status = mapRazorpayPaymentStatus(payment.status, payment.captured);
      return {
        provider: "razorpay",
        providerOrderId: payment.order_id ?? (orderId || null),
        providerPaymentId: payment.id,
        providerSubscriptionId: subId || null,
        rawStatus: payment.status,
        status,
        amountMinor: payment.amount,
        currency: "INR",
        captured: payment.captured === true || payment.status === "captured",
        authorized: payment.status === "authorized",
        failed: payment.status === "failed",
        pending: payment.status === "created" || payment.status === "authorized",
        failureReason: null,
      };
    }

    if (orderId.startsWith("order_")) {
      const order = await rzp.fetchRazorpayOrder(orderId);
      const payments = await rzp.fetchRazorpayPaymentsForOrder(orderId);
      const payment = payments.find((p) => p.status === "captured") ?? payments[0];
      const status = payment
        ? mapRazorpayPaymentStatus(payment.status, payment.captured)
        : order.status === "paid"
          ? "paid"
          : "pending";
      return {
        provider: "razorpay",
        providerOrderId: order.id,
        providerPaymentId: payment?.id ?? null,
        providerSubscriptionId: subId || null,
        rawStatus: payment?.status ?? order.status,
        status,
        amountMinor: payment?.amount ?? order.amount,
        currency: "INR",
        captured: payment?.captured === true || payment?.status === "captured" || order.status === "paid",
        authorized: payment?.status === "authorized",
        failed: payment?.status === "failed",
        pending: status === "pending" || status === "authorized",
        failureReason: null,
      };
    }

    if (subId.startsWith("sub_")) {
      const sub = await rzp.fetchRazorpaySubscription(subId);
      const raw = (sub.status ?? "").toLowerCase();
      const status: PaymentStatus =
        raw === "active" || raw === "completed" ? "paid" : raw === "cancelled" ? "cancelled" : "pending";
      return {
        provider: "razorpay",
        providerOrderId: orderId || null,
        providerPaymentId: paymentId || null,
        providerSubscriptionId: sub.id,
        rawStatus: sub.status,
        status,
        amountMinor: null,
        currency: "INR",
        captured: status === "paid",
        authorized: raw === "authenticated",
        failed: raw === "halted",
        pending: status === "pending",
        failureReason: null,
      };
    }

    return {
      provider: "razorpay",
      providerOrderId: orderId || null,
      providerPaymentId: paymentId || null,
      providerSubscriptionId: subId || null,
      rawStatus: "unknown",
      status: "pending",
      amountMinor: null,
      currency: "INR",
      captured: false,
      authorized: false,
      failed: false,
      pending: true,
      failureReason: "No Razorpay order, payment, or subscription id on this transaction.",
    };
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    return razorpayAdapter.verifyWebhookSignature(payload, signature);
  }

  processWebhook(event: WebhookEvent): Promise<WebhookResult> {
    return razorpayAdapter.processWebhook(event);
  }
}

function mapRazorpayPaymentStatus(status: string, captured?: boolean): PaymentStatus {
  const raw = status.toLowerCase();
  if (captured || raw === "captured") return "paid";
  if (raw === "authorized") return "authorized";
  if (raw === "failed") return "failed";
  if (raw === "refunded") return "refunded";
  return "pending";
}

export const razorpayPaymentProvider = new RazorpayPaymentProvider();
