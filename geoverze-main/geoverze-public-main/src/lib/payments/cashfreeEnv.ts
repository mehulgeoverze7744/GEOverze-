/**
 * Cashfree environment helpers. Secret key never leaves the server.
 * Sandbox is forced until live payments are explicitly approved.
 */

import { assertSandboxOnly, getPaymentEnvironment, isPaymentLiveEnabled } from "./gatewayRuntime";

function read(name: string): string {
  return (process.env[name] ?? "").trim();
}

export const CASHFREE_DEFAULT_API_VERSION = "2025-01-01";

export function getCashfreeAppId(): string {
  return read("CASHFREE_APP_ID") || read("CASHFREE_CLIENT_ID");
}

export function getCashfreeSecretKey(): string {
  return read("CASHFREE_SECRET_KEY") || read("CASHFREE_CLIENT_SECRET");
}

export function getCashfreeApiVersion(): string {
  return read("CASHFREE_API_VERSION") || CASHFREE_DEFAULT_API_VERSION;
}

export function getCashfreeEnvironmentName(): "sandbox" | "production" {
  const raw = read("CASHFREE_ENVIRONMENT").toLowerCase();
  if ((raw === "production" || raw === "live") && isPaymentLiveEnabled()) {
    return "production";
  }
  return "sandbox";
}

/** Official Cashfree PG base URLs. Never invent hosts. */
export function getCashfreePgBaseUrl(): string {
  assertSandboxOnly("cashfree");
  if (getCashfreeEnvironmentName() === "production" && isPaymentLiveEnabled()) {
    return "https://api.cashfree.com/pg";
  }
  return "https://sandbox.cashfree.com/pg";
}

export function isCashfreeServerConfigured(): boolean {
  return getCashfreeAppId().length > 0 && getCashfreeSecretKey().length > 0;
}

export function maskSecret(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return `${trimmed.slice(0, 2)}***`;
  return `${trimmed.slice(0, 4)}…${trimmed.slice(-4)}`;
}

export function getCashfreeDiagnostics() {
  const appId = getCashfreeAppId();
  return {
    configured: isCashfreeServerConfigured(),
    appIdPresent: appId.length > 0,
    secretPresent: getCashfreeSecretKey().length > 0,
    appIdFingerprint: appId ? maskSecret(appId) : "",
    environment: getCashfreeEnvironmentName(),
    apiVersion: getCashfreeApiVersion(),
    paymentEnvironment: getPaymentEnvironment(),
    liveBlocked: !isPaymentLiveEnabled(),
  };
}
