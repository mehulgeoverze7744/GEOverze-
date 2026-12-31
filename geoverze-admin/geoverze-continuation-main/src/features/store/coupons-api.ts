import { supabase } from "@/lib/supabase/client";
import { throwOnError } from "@/lib/supabase/query";

// Coupon tables ship in 20261230140000; generated Database types lag the migration.
const couponDb = supabase as unknown as {
  from: (table: string) => ReturnType<typeof supabase.from>;
  rpc: typeof supabase.rpc;
};

export type CouponSettingsRow = {
  id: number;
  enabled: boolean;
  gstore_enabled: boolean;
  membership_enabled: boolean;
  username_specific_enabled: boolean;
  shared_coupons_enabled: boolean;
  default_discount_percent: number;
  allowed_discount_percents: number[];
  max_discount_percent: number;
  min_purchase_minor: number;
  max_discount_minor: number;
  starts_at: string | null;
  expires_at: string | null;
  max_total_redemptions: number | null;
  max_redemptions_per_user: number;
  customer_eligibility: "all" | "new" | "existing";
  eligible_checkout_types: string[];
  updated_at: string;
};

export type CouponRedemptionRow = {
  id: string;
  coupon_code: string;
  username_key: string;
  discount_percent: number;
  discount_minor: number;
  amount_minor: number;
  checkout_type: string;
  status: string;
  payment_status: string;
  captured_at: string | null;
  reserved_at: string;
  created_at: string;
  gstore_order_id: string | null;
  billing_payment_id: string | null;
  redeemer_user_id: string | null;
  owner_user_id: string;
};

export async function fetchCouponSettings(): Promise<CouponSettingsRow> {
  const data = throwOnError(
    await couponDb.from("gvrze_coupon_settings").select("*").eq("id", 1).single(),
    "Failed to load coupon settings",
  );
  return data as CouponSettingsRow;
}

export async function updateCouponSettings(
  patch: Record<string, unknown>,
): Promise<CouponSettingsRow> {
  const { data, error } = await couponDb.rpc("admin_update_coupon_settings", { _patch: patch });
  if (error || !data) {
    throw new Error(error?.message ?? "Failed to save coupon settings");
  }
  return data as CouponSettingsRow;
}

export async function fetchCouponRedemptions(): Promise<CouponRedemptionRow[]> {
  const data = throwOnError(
    await couponDb
      .from("gvrze_coupon_redemptions")
      .select(
        "id, coupon_code, username_key, discount_percent, discount_minor, amount_minor, checkout_type, status, payment_status, captured_at, reserved_at, created_at, gstore_order_id, billing_payment_id, redeemer_user_id, owner_user_id",
      )
      .order("created_at", { ascending: false })
      .limit(200),
    "Failed to load coupon redemptions",
  );
  return (data ?? []) as CouponRedemptionRow[];
}

export async function setCouponUserOverride(userId: string, disabled: boolean, notes = "") {
  const { error } = await couponDb.rpc("admin_set_coupon_user_override", {
    _user_id: userId,
    _disabled: disabled,
    _notes: notes,
  });
  if (error) throw new Error(error.message);
}

export type PromoCouponRow = {
  id: string;
  code: string;
  discount_percent: number;
  active: boolean;
  checkout_types: string[];
  username_key: string;
  owner_user_id: string;
  label: string | null;
  success_message: string | null;
  max_total_redemptions: number | null;
  max_redemptions_per_user: number | null;
  starts_at: string | null;
  expires_at: string | null;
  updated_at: string;
};

export async function fetchPromoCoupons(): Promise<PromoCouponRow[]> {
  const { data, error } = await couponDb.rpc("admin_list_promo_coupons");
  if (error) throw new Error(error.message);
  return (data ?? []) as PromoCouponRow[];
}

export async function upsertPromoCoupon(
  patch: Record<string, unknown>,
): Promise<PromoCouponRow> {
  const { data, error } = await couponDb.rpc("admin_upsert_promo_coupon", { _patch: patch });
  if (error || !data) throw new Error(error?.message ?? "Failed to save promo coupon");
  return data as PromoCouponRow;
}

export function couponStats(rows: CouponRedemptionRow[]) {
  const captured = rows.filter((row) => row.status === "captured");
  return {
    redeemed: captured.length,
    discountsMinor: captured.reduce((sum, row) => sum + (row.discount_minor ?? 0), 0),
    reserved: rows.filter((row) => row.status === "reserved").length,
  };
}
