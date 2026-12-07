/**
 * PaymentReconciliationService — pull truth from the original gateway.
 * Delayed webhooks must not leave customers stuck on pending after a capture.
 * Provider IDs (sub_*, order_*, cf_*) are never treated as internal UUIDs.
 */

import type { CustomerGatewayId, PaymentReference } from "./types";
import { getPaymentVerificationService } from "./PaymentVerificationService";
import { splitInternalAndProviderIds } from "./cashfreeIds";

export { splitInternalAndProviderIds };

export class PaymentReconciliationService {
  async reconcile(input: {
    provider: CustomerGatewayId;
    reference: PaymentReference;
  }) {
    return getPaymentVerificationService().fetchOriginalStatus(input);
  }
}

let service: PaymentReconciliationService | null = null;

export function getPaymentReconciliationService(): PaymentReconciliationService {
  if (!service) service = new PaymentReconciliationService();
  return service;
}
