/**
 * SubscriptionBillingService — automatic vs manual renewal paths.
 *
 * Automatic: provider recurring subscription / mandate.
 * Manual: one-time order; never claims auto-renewal.
 */

import type { CustomerGatewayId, SubscriptionBillingPath } from "./types";

export function resolveSubscriptionBillingPath(input: {
  requested?: "automatic" | "manual" | null;
  provider: CustomerGatewayId;
  providerSupportsRecurring: boolean;
  recurringCreated: boolean;
}): SubscriptionBillingPath {
  if (input.requested === "manual") return "manual";
  if (!input.providerSupportsRecurring) return "manual";
  if (!input.recurringCreated) return "manual";
  return "automatic";
}

export function renewalCopy(path: SubscriptionBillingPath, cadence: "monthly" | "annual"): string {
  if (path === "automatic") {
    return cadence === "annual"
      ? "Renews automatically every year until you cancel."
      : "Renews automatically every month until you cancel.";
  }
  return cadence === "annual"
    ? "This is a one-time annual payment. You will need to renew manually before it expires."
    : "This is a one-time monthly payment. You will need to renew manually before it expires.";
}

export function isAutomaticRenewal(path: SubscriptionBillingPath | string | null | undefined): boolean {
  return path === "automatic";
}

export class SubscriptionBillingService {
  resolvePath = resolveSubscriptionBillingPath;
  renewalCopy = renewalCopy;
}

let service: SubscriptionBillingService | null = null;

export function getSubscriptionBillingService(): SubscriptionBillingService {
  if (!service) service = new SubscriptionBillingService();
  return service;
}
