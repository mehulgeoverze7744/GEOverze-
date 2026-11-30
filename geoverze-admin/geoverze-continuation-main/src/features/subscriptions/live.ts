import { fetchBillingPayments, fetchSubscriptionPlans, fetchUserSubscriptions } from "@/features/commerce/api";
import { fetchUsers } from "@/features/users/api";
import type {
  BillingCycle,
  PlanTier,
  Subscriber,
  SubscriberStatus,
  SubscriptionPlan,
} from "@/features/subscriptions/types";

function asTier(tier: string): PlanTier {
  if (tier === "pro") return "Pro";
  if (tier === "advance" || tier === "advanced") return "Advanced";
  return "Basic";
}

export async function fetchMappedPlans(): Promise<SubscriptionPlan[]> {
  const [plans, subs] = await Promise.all([fetchSubscriptionPlans(), fetchUserSubscriptions()]);
  return plans
    .filter((plan) => plan.tier !== "explorer")
    .map((plan) => {
      const members = subs.filter((row) => row.plan_tier === plan.tier && (row.status === "active" || row.status === "trialing"));
      return {
        id: plan.tier,
        tier: asTier(plan.tier),
        tagline: plan.display_name,
        monthlyPrice: plan.monthly_price_cents,
        annualPrice: plan.annual_price_cents ?? 0,
        includedSeats: 1,
        monthlyCredits: plan.monthly_credit_grant,
        features: [
          `${plan.monthly_credit_grant} monthly credits`,
          plan.is_creator_plan ? "Creator tools" : "Standard play",
        ],
        subscribers: members.length,
        mrr: members.length * plan.monthly_price_cents,
        popular: plan.tier === "pro",
      };
    });
}

export async function fetchMappedSubscribers(): Promise<Subscriber[]> {
  const [rows, users, payments, plans] = await Promise.all([
    fetchUserSubscriptions(),
    fetchUsers(),
    fetchBillingPayments(),
    fetchSubscriptionPlans(),
  ]);
  const names = new Map(users.map((user) => [user.id, user.displayName || user.email || user.id]));
  const emails = new Map(users.map((user) => [user.id, user.email]));
  const monthly = new Map(plans.map((plan) => [plan.tier, plan.monthly_price_cents]));
  const ltv = new Map<string, number>();
  for (const payment of payments) {
    if (payment.status !== "succeeded") continue;
    const userId = payment.user_id;
    if (!userId) continue;
    ltv.set(userId, (ltv.get(userId) ?? 0) + payment.charge_amount_minor / 100);
  }

  return rows.map((row) => {
    const paid = row.status === "active" || row.status === "trialing";
    const price = monthly.get(row.plan_tier) ?? 0;
    return {
      id: row.id,
      account: names.get(row.user_id) ?? row.user_id,
      contact: emails.get(row.user_id) ?? row.user_id,
      tier: asTier(row.plan_tier),
      cycle: (row.billing_interval === "annual" ? "Annual" : "Monthly") as BillingCycle,
      status: (["active", "trialing", "past_due", "cancelled"].includes(row.status)
        ? row.status
        : "cancelled") as SubscriberStatus,
      seats: 1,
      mrr: paid ? price : 0,
      startedAt: row.started_at,
      renewsAt: row.current_period_end ?? row.started_at,
      lifetimeValue: ltv.get(row.user_id) ?? 0,
      invoices: payments
        .filter((payment) => payment.subscription_id === row.id || payment.user_id === row.user_id)
        .slice(0, 8)
        .map((payment) => ({
          id: payment.id,
          amount: payment.charge_amount_minor / 100,
          status: payment.status === "succeeded" ? "paid" : payment.status === "failed" ? "failed" : "open",
          issuedAt: payment.created_at,
        })),
    };
  });
}

export function billingMrrTrend(
  payments: Array<{ status: string; charge_amount_minor: number; created_at: string }>,
  months = 12,
  now = new Date(),
): { labels: string[]; series: number[] } {
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  const totals = keys.map(() => 0);
  for (const payment of payments) {
    if (payment.status !== "succeeded") continue;
    const idx = keys.indexOf(payment.created_at.slice(0, 7));
    if (idx >= 0) totals[idx] = (totals[idx] ?? 0) + payment.charge_amount_minor / 100;
  }
  const max = Math.max(1, ...totals);
  return {
    labels: keys.map((key) => {
      const [year, month] = key.split("-");
      return new Date(Date.UTC(Number(year), Number(month) - 1, 1)).toLocaleString("en-IN", {
        month: "short",
        timeZone: "UTC",
      });
    }),
    series: totals.map((value) => Math.round((value / max) * 100)),
  };
}
