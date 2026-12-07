/**
 * PaymentProviderRegistry — lookup by provider id.
 * Transactions always keep their original provider; later verify/refund/webhook
 * calls must resolve that same adapter.
 */

import type { PaymentProviderInterface } from "./PaymentProviderInterface";
import type { CustomerGatewayId, ProviderId } from "./types";
import { cashfreePaymentProvider } from "./providers/CashfreePaymentProvider";
import { razorpayPaymentProvider } from "./providers/RazorpayPaymentProvider";
import { stripeAdapter } from "./providers/StripeAdapter.stub";
import { paypalAdapter } from "./providers/PayPalAdapter.stub";

const PROVIDERS: Record<ProviderId, PaymentProviderInterface> = {
  cashfree: cashfreePaymentProvider,
  razorpay: razorpayPaymentProvider,
  stripe: stripeAdapter,
  paypal: paypalAdapter,
  mock: razorpayPaymentProvider,
};

export class PaymentProviderRegistry {
  get(id: ProviderId): PaymentProviderInterface {
    const provider = PROVIDERS[id];
    if (!provider) throw new Error(`Unknown payment provider: ${id}`);
    return provider;
  }

  getCommerce(id: CustomerGatewayId): PaymentProviderInterface {
    return this.get(id);
  }

  list(): PaymentProviderInterface[] {
    return [PROVIDERS.cashfree, PROVIDERS.razorpay, PROVIDERS.stripe, PROVIDERS.paypal];
  }
}

let registry: PaymentProviderRegistry | null = null;

export function getPaymentProviderRegistry(): PaymentProviderRegistry {
  if (!registry) registry = new PaymentProviderRegistry();
  return registry;
}
