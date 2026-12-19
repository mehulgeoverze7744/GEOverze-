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
  return pickMembershipForCheckout((data ?? []) as MembershipCheckoutRecord[]);
}
