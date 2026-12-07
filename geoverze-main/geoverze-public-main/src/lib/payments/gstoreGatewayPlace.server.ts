import type { CustomerGatewayId } from "./types";
import { getPaymentOrchestrator } from "./PaymentOrchestrator";
import { isCashfreeServerConfigured } from "./cashfreeEnv";
import { isRazorpayServerConfigured } from "./razorpayServer";
import { createCashfreeOrder, sandboxCustomerPhone } from "./cashfreeClient.server";
import { cashfreeOrderId, paiseToCashfreeRupees } from "./cashfreeIds";
import { getCashfreeEnvironmentName } from "./cashfreeEnv";
import { placeRazorpayOrder } from "@/features/store/lib/gstoreRazorpay.server";

export type GstoreGatewaySession = {
  provider: CustomerGatewayId;
  providerOrderId: string;
  paymentSessionId: string | null;
  razorpayKeyId: string;
  cashfreeMode: "sandbox" | "production";
};

export function resolveGstoreGateway(requested?: string | null): CustomerGatewayId {
  return getPaymentOrchestrator().resolveProvider(requested, isRazorpayServerConfigured());
}

export async function placeGstoreGatewayPayment(input: {
  provider?: string | null;
  orderId: string;
  paymentId: string;
  orderNumber: string;
  totalMinor: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  guest?: boolean;
}): Promise<GstoreGatewaySession> {
  const provider = resolveGstoreGateway(input.provider);

  if (provider === "cashfree") {
    if (!isCashfreeServerConfigured()) {
      throw new Error("Cashfree is not configured. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY.");
    }
    const merchantOrderId = cashfreeOrderId(input.orderId);
    const order = await createCashfreeOrder({
      orderId: merchantOrderId,
      amountRupees: paiseToCashfreeRupees(input.totalMinor),
      customer: {
        id: input.paymentId.replace(/-/g, "").slice(0, 50),
        name: input.customerName,
        email: input.customerEmail,
        phone: sandboxCustomerPhone(input.customerPhone),
      },
      tags: {
        checkout: input.guest ? "gstore_guest" : "gstore",
        gstore_order_id: input.orderId,
        gstore_payment_id: input.paymentId,
        order_number: input.orderNumber,
      },
      idempotencyKey: `${provider}:${input.paymentId}`,
    });
    const sessionId = order.payment_session_id ?? "";
    if (!sessionId) throw new Error("Cashfree did not return a payment session.");
    return {
      provider: "cashfree",
      providerOrderId: order.order_id ?? merchantOrderId,
      paymentSessionId: sessionId,
      razorpayKeyId: "",
      cashfreeMode: getCashfreeEnvironmentName(),
    };
  }

  const placed = await placeRazorpayOrder({
    orderId: input.orderId,
    paymentId: input.paymentId,
    orderNumber: input.orderNumber,
    totalMinor: input.totalMinor,
    customerEmail: input.customerEmail,
    notes: { order_type: input.guest ? "gstore_guest" : "gstore_one_time" },
  });
  if (!placed.rzpOrderId) {
    throw new Error("Razorpay keys not configured.");
  }
  return {
    provider: "razorpay",
    providerOrderId: placed.rzpOrderId,
    paymentSessionId: null,
    razorpayKeyId: placed.rzpKeyId,
    cashfreeMode: "sandbox",
  };
}

export async function verifyCashfreeGstoreOrder(input: {
  providerOrderId: string;
  expectedAmountMinor: number;
}): Promise<{ paymentId: string }> {
  const { fetchCashfreeOrder, fetchCashfreePaymentsForOrder } = await import("./cashfreeClient.server");
  const { cashfreeReadyForCaptureFulfillment, pickSuccessfulCashfreePayment } = await import(
    "./cashfreeReconcileLogic"
  );
  const order = await fetchCashfreeOrder(input.providerOrderId);
  const payments = await fetchCashfreePaymentsForOrder(input.providerOrderId);
  const success = pickSuccessfulCashfreePayment(payments, input.expectedAmountMinor / 100);
  if (!cashfreeReadyForCaptureFulfillment(order, success) || !success?.cf_payment_id) {
    throw new Error("Cashfree has not captured this payment yet.");
  }
  return { paymentId: String(success.cf_payment_id) };
}
