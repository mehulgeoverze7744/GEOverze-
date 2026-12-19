import type { SupabaseClient } from "@supabase/supabase-js";

import {
  pickMembershipForCheckout,
  type MembershipCheckoutRecord,
} from "./membershipCheckoutGuard";

const MEMBERSHIP_CHECKOUT_STATUSES = [
  "active",
  "trialing",
  "past_due",
  "pending",
  "incomplete",
] as const;

export async function loadMembershipForCheckout(
  sb: SupabaseClient,
): Promise<MembershipCheckoutRecord | null> {
  const { data: authData, error: authError } = await sb.auth.getUser();
  if (authError || !authData.user) {
    throw new Error("Authentication required");
  }
  const userId = authData.user.id;

  const { data, error } = await sb
    .from("user_subscriptions")
    .select(
      "id, plan_tier, billing_interval, status, current_period_start, current_period_end, provider_name, created_at",
    )
    .eq("user_id", userId)
    .in("status", [...MEMBERSHIP_CHECKOUT_STATUSES])
    .order("created_at", { ascending: false })
    .limit(8);

  if (error) throw new Error(error.message);
  const rows = (data ?? []) as MembershipCheckoutRecord[];
  if (rows.length === 0) return null;

  const subIds = rows.map((r) => r.id);
  const { data: billingRows } = await sb
    .from("billing_payments")
    .select("subscription_id, status, created_at")
    .eq("user_id", userId)
    .in("subscription_id", subIds)
    .order("created_at", { ascending: false });

  const latestPayBySub = new Map<string, string>();
  for (const bp of billingRows ?? []) {
    const sid = bp.subscription_id as string;
    if (!sid || latestPayBySub.has(sid)) continue;
    latestPayBySub.set(sid, (bp.status as string) ?? "");
  }

  const enriched = rows.map((row) => ({
    ...row,
    latest_payment_status: latestPayBySub.get(row.id) ?? null,
  }));

  return pickMembershipForCheckout(enriched);
}
