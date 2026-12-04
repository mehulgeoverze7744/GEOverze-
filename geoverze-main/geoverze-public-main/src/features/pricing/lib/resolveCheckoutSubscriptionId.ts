/** Resolve GVRZE subscription UUID from URL hints (internal id, Razorpay sub_ / order_, or pay_). */

import type { SupabaseClient } from "@supabase/supabase-js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isGvrzeSubscriptionUuid(value: string): boolean {
  return UUID_RE.test(value.trim());
}

export async function resolveOwnedCheckoutSubscriptionId(
  userClient: SupabaseClient,
  input: { subscription_id?: string | null; payment_id?: string | null },
): Promise<string | null> {
  const rawSub = input.subscription_id?.trim() ?? "";
  if (rawSub && isGvrzeSubscriptionUuid(rawSub)) {
    return rawSub;
  }

  if (rawSub.startsWith("sub_") || rawSub.startsWith("order_")) {
    const { data: byProvider } = await userClient
      .from("user_subscriptions")
      .select("id")
      .eq("provider_subscription_id", rawSub)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (byProvider?.id) return byProvider.id;
  }

  const paymentId = input.payment_id?.trim() ?? "";
  if (paymentId.startsWith("pay_")) {
    const { data: billing } = await userClient
      .from("billing_payments")
      .select("subscription_id")
      .eq("provider_payment_id", paymentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (billing?.subscription_id) return billing.subscription_id;
  }

  if (!rawSub) return null;

  return isGvrzeSubscriptionUuid(rawSub) ? rawSub : null;
}