import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { matchCouponToOwners, normalizeCouponCode } from "./couponCode.ts";
import { evaluateGvrzeCoupon } from "./couponEvaluate.ts";
import {
  DEFAULT_GVRZE_COUPON_SETTINGS,
  type GvrzeCouponCheckoutType,
  type GvrzeCouponCustomerEligibility,
  type GvrzeCouponQuote,
  type GvrzeCouponSettings,
} from "./couponTypes.ts";

function getSupabaseUrl(): string {
  return process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
}

function makeServiceClient(): SupabaseClient {
  const url = getSupabaseUrl();
  const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  if (!url || !serviceRole) {
    throw new Error("Supabase service role is required to validate coupons.");
  }
  return createClient(url, serviceRole, { auth: { persistSession: false } });
}

type SettingsRow = {
  enabled: boolean;
  gstore_enabled: boolean;
  membership_enabled: boolean;
  username_specific_enabled: boolean;
  shared_coupons_enabled: boolean;
  default_discount_percent: number;
  allowed_discount_percents: number[] | null;
  max_discount_percent: number;
  min_purchase_minor: number;
  max_discount_minor: number;
  starts_at: string | null;
  expires_at: string | null;
  max_total_redemptions: number | null;
  max_redemptions_per_user: number;
  customer_eligibility: string;
  eligible_checkout_types: string[] | null;
};

function mapSettings(row: SettingsRow | null): GvrzeCouponSettings {
  if (!row) return DEFAULT_GVRZE_COUPON_SETTINGS;
  const eligibility = GVRZE_ELIGIBILITY.has(row.customer_eligibility)
    ? (row.customer_eligibility as GvrzeCouponCustomerEligibility)
    : DEFAULT_GVRZE_COUPON_SETTINGS.customerEligibility;
  const types = (row.eligible_checkout_types ?? []).filter(
    (value): value is GvrzeCouponCheckoutType => value === "gstore" || value === "membership",
  );
  return {
    enabled: row.enabled,
    gstoreEnabled: row.gstore_enabled,
    membershipEnabled: row.membership_enabled,
    usernameSpecificEnabled: row.username_specific_enabled,
    sharedCouponsEnabled: row.shared_coupons_enabled,
    defaultDiscountPercent: row.default_discount_percent,
    allowedDiscountPercents:
      row.allowed_discount_percents ?? DEFAULT_GVRZE_COUPON_SETTINGS.allowedDiscountPercents,
    maxDiscountPercent: row.max_discount_percent,
    minPurchaseMinor: row.min_purchase_minor,
    maxDiscountMinor: row.max_discount_minor,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    maxTotalRedemptions: row.max_total_redemptions,
    maxRedemptionsPerUser: row.max_redemptions_per_user,
    customerEligibility: eligibility,
    eligibleCheckoutTypes:
      types.length > 0 ? types : DEFAULT_GVRZE_COUPON_SETTINGS.eligibleCheckoutTypes,
  };
}

const GVRZE_ELIGIBILITY = new Set(["all", "new", "existing"]);

export async function loadGvrzeCouponSettings(
  client: SupabaseClient = makeServiceClient(),
): Promise<GvrzeCouponSettings> {
  const { data, error } = await client
    .from("gvrze_coupon_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(`Failed to load coupon settings: ${error.message}`);
  return mapSettings((data as SettingsRow | null) ?? null);
}

async function isNewCustomer(client: SupabaseClient, userId: string | null): Promise<boolean> {
  if (!userId) return true;
  const [{ count: paidOrders }, { data: membership }] = await Promise.all([
    client
      .from("gstore_orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("payment_status", "paid"),
    client
      .from("user_subscriptions")
      .select("id, status")
      .eq("user_id", userId)
      .in("status", ["active", "trialing"])
      .limit(1)
      .maybeSingle(),
  ]);
  return (paidOrders ?? 0) === 0 && !membership;
}

async function usageCounts(
  client: SupabaseClient,
  couponCode: string,
  redeemerUserId: string | null,
): Promise<{
  captured: number;
  reserved: number;
  capturedByRedeemer: number;
  reservedByRedeemer: number;
}> {
  const nowIso = new Date().toISOString();
  const { data, error } = await client
    .from("gvrze_coupon_redemptions")
    .select("status, redeemer_user_id, expires_at")
    .eq("coupon_code", couponCode);
  if (error) throw new Error(`Failed to load coupon usage: ${error.message}`);
  const rows = (data ?? []) as Array<{
    status: string;
    redeemer_user_id: string | null;
    expires_at: string;
  }>;
  const active = rows.filter(
    (row) => row.status === "captured" || (row.status === "reserved" && row.expires_at > nowIso),
  );
  const captured = active.filter((row) => row.status === "captured").length;
  const reserved = active.filter((row) => row.status === "reserved").length;
  const mine = redeemerUserId
    ? active.filter((row) => row.redeemer_user_id === redeemerUserId)
    : [];
  return {
    captured,
    reserved,
    capturedByRedeemer: mine.filter((row) => row.status === "captured").length,
    reservedByRedeemer: mine.filter((row) => row.status === "reserved").length,
  };
}

type PromoCouponRow = {
  code: string;
  discount_percent: number;
  active: boolean;
  checkout_types: string[] | null;
  username_key: string;
  owner_user_id: string;
  success_message: string | null;
  max_total_redemptions: number | null;
  max_redemptions_per_user: number | null;
  starts_at: string | null;
  expires_at: string | null;
};

async function loadPromoCoupon(
  client: SupabaseClient,
  rawCode: string,
): Promise<PromoCouponRow | null> {
  const code = normalizeCouponCode(rawCode);
  if (!code) return null;
  const { data, error } = await client
    .from("gvrze_promo_coupons")
    .select(
      "code, discount_percent, active, checkout_types, username_key, owner_user_id, success_message, max_total_redemptions, max_redemptions_per_user, starts_at, expires_at",
    )
    .eq("code", code)
    .maybeSingle();
  if (error) {
    throw new Error(`Failed to load promo coupon: ${error.message}`);
  }
  return (data as PromoCouponRow | null) ?? null;
}

export async function quoteGvrzeCoupon(input: {
  code: string;
  checkoutType: GvrzeCouponCheckoutType;
  amountMinor: number;
  redeemerUserId: string | null;
}): Promise<GvrzeCouponQuote | { error: string }> {
  const client = makeServiceClient();
  const settings = await loadGvrzeCouponSettings(client);

  const promo = await loadPromoCoupon(client, input.code);
  if (promo) {
    if (!promo.active) {
      return { error: "This coupon is no longer active." };
    }
    const promoCheckout = (promo.checkout_types ?? ["gstore", "membership"]).filter(
      (value): value is GvrzeCouponCheckoutType => value === "gstore" || value === "membership",
    );
    const code = normalizeCouponCode(input.code);
    const usage = await usageCounts(client, code, input.redeemerUserId);
    const newCustomer = await isNewCustomer(client, input.redeemerUserId);
    const evaluated = evaluateGvrzeCoupon({
      settings,
      checkoutType: input.checkoutType,
      code,
      username: promo.username_key,
      ownerUserId: promo.owner_user_id,
      percent: promo.discount_percent,
      amountMinor: input.amountMinor,
      redeemerUserId: input.redeemerUserId,
      isNewCustomer: newCustomer,
      capturedCount: usage.captured,
      reservedCount: usage.reserved,
      capturedByRedeemer: usage.capturedByRedeemer,
      reservedByRedeemer: usage.reservedByRedeemer,
      ownerDisabled: false,
      sharedPromo: true,
      promoCheckoutTypes: promoCheckout,
      promoStartsAt: promo.starts_at,
      promoExpiresAt: promo.expires_at,
      promoMaxTotalRedemptions: promo.max_total_redemptions,
      promoMaxRedemptionsPerUser: promo.max_redemptions_per_user,
    });
    if ("error" in evaluated) return evaluated;
    const successMessage =
      promo.success_message?.trim() ||
      `${code} applied – ${promo.discount_percent}% discount unlocked!`;
    return { ...evaluated, message: successMessage };
  }

  const { data: ownerRows, error: ownerError } = await client.rpc("resolve_gvrze_coupon_owner", {
    _code: input.code,
  });
  if (ownerError) return { error: "Could not validate this coupon." };
  const owners = (
    (ownerRows ?? []) as Array<{ user_id: string; username: string; discount_percent: number }>
  ).map((row) => ({ userId: row.user_id, username: row.username }));
  const parsed = matchCouponToOwners(input.code, owners);
  if ("error" in parsed) return parsed;

  const { data: override } = await client
    .from("gvrze_coupon_user_overrides")
    .select("disabled")
    .eq("user_id", parsed.owner.userId)
    .maybeSingle();

  const usage = await usageCounts(client, parsed.code, input.redeemerUserId);
  const newCustomer = await isNewCustomer(client, input.redeemerUserId);

  return evaluateGvrzeCoupon({
    settings,
    checkoutType: input.checkoutType,
    code: parsed.code,
    username: parsed.owner.username,
    ownerUserId: parsed.owner.userId,
    percent: parsed.percent,
    amountMinor: input.amountMinor,
    redeemerUserId: input.redeemerUserId,
    isNewCustomer: newCustomer,
    capturedCount: usage.captured,
    reservedCount: usage.reserved,
    capturedByRedeemer: usage.capturedByRedeemer,
    reservedByRedeemer: usage.reservedByRedeemer,
    ownerDisabled: Boolean((override as { disabled?: boolean } | null)?.disabled),
  });
}

export async function reserveGvrzeCoupon(input: {
  quote: GvrzeCouponQuote;
  redeemerUserId: string | null;
  gstoreOrderId?: string | null;
  billingPaymentId?: string | null;
}): Promise<string> {
  const client = makeServiceClient();
  const { data, error } = await client.rpc("reserve_gvrze_coupon", {
    _coupon_code: input.quote.code,
    _username_key: input.quote.username,
    _discount_percent: input.quote.percent,
    _discount_minor: input.quote.discountMinor,
    _amount_minor: input.quote.amountMinor,
    _checkout_type: input.quote.checkoutType,
    _owner_user_id: input.quote.ownerUserId,
    _redeemer_user_id: input.redeemerUserId,
    _gstore_order_id: input.gstoreOrderId ?? null,
    _billing_payment_id: input.billingPaymentId ?? null,
  });
  if (error || typeof data !== "string") {
    throw new Error(error?.message ?? "Could not reserve this coupon.");
  }
  return data;
}

export function couponErrorMessage(result: GvrzeCouponQuote | { error: string }): string {
  return "error" in result ? result.error : result.message;
}
