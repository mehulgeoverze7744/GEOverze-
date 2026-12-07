/**
 * PaymentVerificationService — always verifies against the original provider.
 * Client callbacks never activate memberships by themselves.
 */

import type { CustomerGatewayId, PaymentReference, VerificationResult } from "./types";
import { getPaymentProviderRegistry } from "./PaymentProviderRegistry";

export class PaymentVerificationService {
  async verifyStoredProvider(input: {
    provider: CustomerGatewayId;
    orderId: string;
    paymentId: string;
    providerOrderId: string;
    providerPaymentId: string;
    providerSignature: string;
    amountMinor: number;
    billingType: "ONE_TIME" | "RECURRING";
    purpose: "GSTORE_ORDER" | "SUBSCRIPTION";
  }): Promise<VerificationResult> {
    const provider = getPaymentProviderRegistry().get(input.provider);
    return provider.verifyPayment({
      orderId: input.orderId,
      paymentId: input.paymentId,
      providerOrderId: input.providerOrderId,
      providerPaymentId: input.providerPaymentId,
      providerSignature: input.providerSignature,
      billingType: input.billingType,
      purpose: input.purpose,
      amountMinor: input.amountMinor,
      currency: "INR",
    });
  }

  async fetchOriginalStatus(input: {
    provider: CustomerGatewayId;
    reference: PaymentReference;
  }) {
    return getPaymentProviderRegistry().get(input.provider).fetchPaymentStatus(input.reference);
  }
}

let service: PaymentVerificationService | null = null;

export function getPaymentVerificationService(): PaymentVerificationService {
  if (!service) service = new PaymentVerificationService();
  return service;
}
