/**
 * Cashfree merchant identifiers.
 * order_id / subscription_id / refund_id: 3–45 chars, alphanumeric + _ -
 * Internal GVRZE UUIDs are stored separately and never sent as Cashfree IDs
 * with hyphens-only UUID format when a compact merchant id is required.
 */

const CF_ID_PATTERN = /^[A-Za-z0-9_-]{3,45}$/;

export function compactUuid(uuid: string): string {
  return uuid.replace(/-/g, "").toLowerCase();
}

export function cashfreeOrderId(internalUuid: string): string {
  return `gvrzo${compactUuid(internalUuid).slice(0, 32)}`.slice(0, 45);
}

export function cashfreeSubscriptionId(internalUuid: string): string {
  return `gvrzs${compactUuid(internalUuid).slice(0, 32)}`.slice(0, 45);
}

export function cashfreeRefundId(internalUuid: string): string {
  return `gvrzr${compactUuid(internalUuid).slice(0, 45)}`.slice(0, 45);
}

export function isCashfreeMerchantId(value: string): boolean {
  return CF_ID_PATTERN.test(value);
}

export function isInternalUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function splitInternalAndProviderIds(raw: string | null | undefined): {
  internalUuid: string | null;
  providerId: string | null;
} {
  const value = (raw ?? "").trim();
  if (!value) return { internalUuid: null, providerId: null };
  if (isInternalUuid(value)) return { internalUuid: value, providerId: null };
  return { internalUuid: null, providerId: value };
}

/** Cashfree amounts are rupees with up to 2 decimals, not paise. */
export function paiseToCashfreeRupees(amountMinor: number): number {
  return Math.round(amountMinor) / 100;
}

export function cashfreeRupeesToPaise(amount: number): number {
  return Math.round(amount * 100);
}
