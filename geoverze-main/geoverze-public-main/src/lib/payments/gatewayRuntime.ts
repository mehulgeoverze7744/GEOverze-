/**
 * Sandbox-locked payment runtime.
 *
 * THIS IMPLEMENTATION IS TEST-ONLY. Production/live charges require explicit
 * approval and PAYMENT_LIVE_ENABLED=true. Until then every Cashfree and
 * Razorpay API call uses sandbox/test endpoints and credentials.
 */

import type { CustomerGatewayId, PaymentEnvironment, ProviderId } from "./types";

function readEnv(name: string): string {
  return (process.env[name] ?? "").trim();
}

function isTruthy(value: string): boolean {
  return value === "true" || value === "1" || value === "yes";
}

/** Live charges are never enabled by this implementation. */
export function isPaymentLiveEnabled(): boolean {
  return false;
}

export function getPaymentEnvironment(): PaymentEnvironment {
  const raw = readEnv("PAYMENT_ENVIRONMENT").toLowerCase();
  if (raw === "production" || raw === "live") {
    if (!isPaymentLiveEnabled()) return "sandbox";
    return "production";
  }
  return "sandbox";
}

export function isSandboxPaymentEnvironment(): boolean {
  return getPaymentEnvironment() === "sandbox";
}

export function parseEnabledFlag(name: string, fallback: boolean): boolean {
  const raw = readEnv(name).toLowerCase();
  if (!raw) return fallback;
  if (raw === "false" || raw === "0" || raw === "no") return false;
  return isTruthy(raw);
}

export function getConfiguredPrimaryGateway(): CustomerGatewayId {
  const raw = readEnv("PRIMARY_PAYMENT_GATEWAY").toLowerCase();
  if (raw === "razorpay") return "razorpay";
  return "cashfree";
}

export function getConfiguredSecondaryGateway(): CustomerGatewayId {
  const raw = readEnv("SECONDARY_PAYMENT_GATEWAY").toLowerCase();
  if (raw === "cashfree") return "cashfree";
  return "razorpay";
}

export function isCashfreeEnvEnabled(): boolean {
  return parseEnabledFlag("CASHFREE_ENABLED", true);
}

export function isRazorpayEnvEnabled(): boolean {
  return parseEnabledFlag("RAZORPAY_ENABLED", true);
}

export function isCommerceGateway(id: string): id is CustomerGatewayId {
  return id === "cashfree" || id === "razorpay";
}

export function assertSandboxOnly(provider: ProviderId): void {
  if (isPaymentLiveEnabled()) return;
  if (provider === "mock") return;
  if (getPaymentEnvironment() !== "sandbox") {
    throw new Error(
      `${provider} live payments are blocked. This GVRZE build is sandbox-only until explicit approval.`,
    );
  }
}
