/**
 * PaymentOrchestrator — business entry point for creating checkout sessions.
 * Never silently switches providers. Never reuses a session across gateways.
 */

import type { PaymentProviderInterface } from "./PaymentProviderInterface";
import type { CustomerGatewayId, PaymentPurpose } from "./types";
import {
  defaultCheckoutGateway,
  offerAlternateGateway,
  resolveCustomerGatewayChoice,
  type GatewayAvailability,
} from "./gatewaySelection";
import { getPaymentProviderRegistry } from "./PaymentProviderRegistry";
import {
  getConfiguredPrimaryGateway,
  getConfiguredSecondaryGateway,
  isCashfreeEnvEnabled,
  isRazorpayEnvEnabled,
} from "./gatewayRuntime";
import { isCashfreeServerConfigured } from "./cashfreeEnv";

export type OrchestratorGatewayView = GatewayAvailability;

export class PaymentOrchestrator {
  listGatewayAvailability(input?: {
    cashfreeConfigured?: boolean;
    razorpayConfigured?: boolean;
  }): OrchestratorGatewayView[] {
    const cashfreeConfigured = input?.cashfreeConfigured ?? isCashfreeServerConfigured();
    const razorpayConfigured = input?.razorpayConfigured ?? false;
    const primary = getConfiguredPrimaryGateway();
    const secondary = getConfiguredSecondaryGateway();
    return [
      {
        id: "cashfree",
        name: "Cashfree",
        enabled: isCashfreeEnvEnabled(),
        configured: cashfreeConfigured,
        role: primary === "cashfree" ? "primary" : "secondary",
      },
      {
        id: "razorpay",
        name: "Razorpay",
        enabled: isRazorpayEnvEnabled(),
        configured: razorpayConfigured,
        role: secondary === "razorpay" || primary === "razorpay" ? (primary === "razorpay" ? "primary" : "secondary") : "secondary",
      },
    ];
  }

  resolveProvider(requested: string | null | undefined, razorpayConfigured: boolean): CustomerGatewayId {
    const gateways = this.listGatewayAvailability({
      cashfreeConfigured: isCashfreeServerConfigured(),
      razorpayConfigured,
    });
    const resolved = resolveCustomerGatewayChoice({ requested, gateways });
    if (!resolved.provider) {
      throw new Error("No payment gateway is enabled and configured.");
    }
    return resolved.provider;
  }

  defaultProvider(razorpayConfigured: boolean): CustomerGatewayId | null {
    return defaultCheckoutGateway(
      this.listGatewayAvailability({
        cashfreeConfigured: isCashfreeServerConfigured(),
        razorpayConfigured,
      }),
    );
  }

  alternateAfterFailure(input: {
    failedProvider: CustomerGatewayId;
    paymentStatus: "pending" | "failed" | "cancelled" | "paid" | "authorized" | "expired";
    razorpayConfigured: boolean;
  }) {
    return offerAlternateGateway({
      failedProvider: input.failedProvider,
      paymentStatus: input.paymentStatus,
      gateways: this.listGatewayAvailability({
        cashfreeConfigured: isCashfreeServerConfigured(),
        razorpayConfigured: input.razorpayConfigured,
      }),
    });
  }

  providerForStoredTransaction(storedProvider: string): PaymentProviderInterface {
    if (storedProvider !== "cashfree" && storedProvider !== "razorpay") {
      throw new Error(`Transaction is bound to provider "${storedProvider}" and cannot be verified elsewhere.`);
    }
    return getPaymentProviderRegistry().get(storedProvider);
  }
}

let orchestrator: PaymentOrchestrator | null = null;

export function getPaymentOrchestrator(): PaymentOrchestrator {
  if (!orchestrator) orchestrator = new PaymentOrchestrator();
  return orchestrator;
}

export function checkoutIdempotencyKey(input: {
  provider: CustomerGatewayId;
  purpose: PaymentPurpose | string;
  subject: string;
}): string {
  return `${input.provider}:${input.purpose}:${input.subject}`.slice(0, 256);
}
