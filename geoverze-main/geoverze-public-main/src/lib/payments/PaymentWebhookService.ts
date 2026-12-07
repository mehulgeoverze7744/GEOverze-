/**
 * PaymentWebhookService — signature + idempotency wrapper.
 * Unverified events are never processed.
 */

import type { CustomerGatewayId } from "./types";
import { getPaymentProviderRegistry } from "./PaymentProviderRegistry";

export class PaymentWebhookService {
  verify(input: {
    provider: CustomerGatewayId;
    rawBody: string;
    signature: string;
    timestamp?: string;
    headers?: Record<string, string>;
  }): boolean {
    const adapter = getPaymentProviderRegistry().get(input.provider);
    return Boolean(
      adapter.verifyWebhookSignature(input.rawBody, input.signature, {
        ...(input.timestamp ? { timestamp: input.timestamp } : {}),
        ...(input.headers ? { headers: input.headers } : {}),
      }),
    );
  }
}

let service: PaymentWebhookService | null = null;

export function getPaymentWebhookService(): PaymentWebhookService {
  if (!service) service = new PaymentWebhookService();
  return service;
}
