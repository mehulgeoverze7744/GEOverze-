/**
 * Pure customer gateway selection rules.
 *
 * - Cashfree is automatically selected whenever it is enabled and configured.
 * - Customers may switch to Razorpay before paying.
 * - A Cashfree failure never silently starts Razorpay. The UI must offer it.
 * - Pending transactions must not spawn a second order.
 */

import type { CustomerGatewayId } from "./types";

export type GatewayAvailability = {
  id: CustomerGatewayId;
  name: string;
  enabled: boolean;
  configured: boolean;
  role: "primary" | "secondary";
};

export type SelectableGateway = GatewayAvailability & {
  selectable: boolean;
};

export function isGatewaySelectable(gateway: GatewayAvailability): boolean {
  return gateway.enabled && gateway.configured;
}

export function listSelectableGateways(gateways: GatewayAvailability[]): SelectableGateway[] {
  return gateways
    .filter((gateway) => isGatewaySelectable(gateway))
    .map((gateway) => ({ ...gateway, selectable: true }));
}

/**
 * Default checkout gateway: Cashfree whenever it is selectable, otherwise the
 * first selectable gateway (Razorpay). Never returns a disabled provider.
 */
export function defaultCheckoutGateway(
  gateways: GatewayAvailability[],
): CustomerGatewayId | null {
  const selectable = listSelectableGateways(gateways);
  const cashfree = selectable.find((gateway) => gateway.id === "cashfree");
  if (cashfree) return "cashfree";
  return selectable[0]?.id ?? null;
}

export function resolveCustomerGatewayChoice(input: {
  requested: string | null | undefined;
  gateways: GatewayAvailability[];
}): { provider: CustomerGatewayId | null; reason: string } {
  const selectable = listSelectableGateways(input.gateways);
  if (selectable.length === 0) {
    return { provider: null, reason: "no_configured_gateway" };
  }

  const requested = (input.requested ?? "").trim().toLowerCase();
  if (requested) {
    const match = selectable.find((gateway) => gateway.id === requested);
    if (!match) {
      return {
        provider: defaultCheckoutGateway(input.gateways),
        reason: "requested_gateway_unavailable",
      };
    }
    return { provider: match.id, reason: "customer_selected" };
  }

  return {
    provider: defaultCheckoutGateway(input.gateways),
    reason: "default_primary",
  };
}

export type AlternateGatewayDecision =
  | { allowed: true; alternate: CustomerGatewayId }
  | { allowed: false; reason: "pending_same_session" | "no_alternate" | "not_failed" };

/**
 * After a Cashfree failure, Razorpay may be offered as a new transaction.
 * Pending (not failed) sessions must not start another gateway.
 */
export function offerAlternateGateway(input: {
  failedProvider: CustomerGatewayId;
  paymentStatus: "pending" | "failed" | "cancelled" | "paid" | "authorized" | "expired";
  gateways: GatewayAvailability[];
}): AlternateGatewayDecision {
  if (input.paymentStatus === "pending" || input.paymentStatus === "authorized") {
    return { allowed: false, reason: "pending_same_session" };
  }
  if (input.paymentStatus !== "failed" && input.paymentStatus !== "cancelled" && input.paymentStatus !== "expired") {
    return { allowed: false, reason: "not_failed" };
  }
  const alternate: CustomerGatewayId = input.failedProvider === "cashfree" ? "razorpay" : "cashfree";
  const selectable = listSelectableGateways(input.gateways);
  if (!selectable.some((gateway) => gateway.id === alternate)) {
    return { allowed: false, reason: "no_alternate" };
  }
  return { allowed: true, alternate };
}

export function gatewayDisplayName(id: CustomerGatewayId): string {
  return id === "cashfree" ? "Cashfree" : "Razorpay";
}

export function gatewayFailureMessage(id: CustomerGatewayId, detail?: string): string {
  const name = gatewayDisplayName(id);
  const trimmed = (detail ?? "").trim();
  if (trimmed) return `${name} could not complete this payment. ${trimmed}`;
  return `${name} could not complete this payment. You can try the other gateway without reusing this session.`;
}
