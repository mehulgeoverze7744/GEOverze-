import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { ChartCard } from "@/components/shared/chart-card";
import { PageBody } from "@/components/shared/page-body";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatGrid } from "@/components/shared/stat-grid";
import { fetchBillingPayments } from "@/features/commerce/api";
import { summarizeSubscriptions } from "@/features/subscriptions/data";
import { billingMrrTrend, fetchMappedPlans, fetchMappedSubscribers } from "@/features/subscriptions/live";
import { adminKeys } from "@/lib/admin/keys";
import { useAdminQuery } from "@/lib/admin/hooks";
import { moneyCatalogRupees, num } from "@/lib/format";

export const Route = createFileRoute("/subscriptions/analytics")({
  head: () => ({
    meta: [
      { title: "Subscription Analytics — GVRZE Admin" },
      {
        name: "description",
        content: "MRR growth, plan mix, seat expansion and churn across GVRZE subscriptions.",
      },
      { property: "og:title", content: "Subscription Analytics — GVRZE Admin" },
      { property: "og:description", content: "MRR growth, plan mix and churn analytics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubscriptionAnalyticsPage,
});

function SubscriptionAnalyticsPage() {
  const plansQuery = useAdminQuery(adminKeys.subscriptions, fetchMappedPlans);
  const subsQuery = useAdminQuery(adminKeys.subscribers, fetchMappedSubscribers);
  const paymentsQuery = useAdminQuery(adminKeys.payments, fetchBillingPayments);
  const subscriptionPlans = plansQuery.data ?? [];
  const subscribers = subsQuery.data ?? [];
  const summary = useMemo(() => summarizeSubscriptions(subscribers), [subscribers]);
  const trend = useMemo(
    () => billingMrrTrend(paymentsQuery.data ?? []),
    [paymentsQuery.data],
  );
  const maxPlanMrr = Math.max(...subscriptionPlans.map((plan) => plan.mrr), 1);

  return (
    <>
      <PageHeader
        title="Subscription Analytics"
        description="MRR is catalog monthly price × active/trialing subscribers. The chart uses succeeded billing_payments only."
      />

      <PageBody>
        <StatGrid columns={4} label="Subscription analytics">
          <StatCard label="MRR" value={moneyCatalogRupees(summary.mrr)} />
          <StatCard label="ARR" value={moneyCatalogRupees(summary.arr)} />
          <StatCard label="Paid seats" value={num(summary.seats)} />
          <StatCard label="Cancelled share" value={`${summary.churnRate}%`} hint="cancelled / all rows" />
        </StatGrid>

        <ChartCard
          title="Succeeded billing by month"
          description="Verified subscription charges, not pending checkouts"
          series={trend.series}
          labels={trend.labels}
        />

        <section
          aria-labelledby="plan-mix"
          className="space-y-3 rounded-lg border border-border bg-card p-4"
        >
          <h2 id="plan-mix" className="text-sm font-semibold text-foreground">
            Revenue by plan
          </h2>
          {subscriptionPlans.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data available yet.</p>
          ) : (
            <ul className="space-y-2">
              {subscriptionPlans.map((plan) => (
                <li key={plan.id} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-foreground">
                      {plan.tier}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {num(plan.subscribers)} subscribers
                      </span>
                    </span>
                    <span className="text-muted-foreground tabular">{moneyCatalogRupees(plan.mrr)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary/60"
                      style={{ width: `${Math.round((plan.mrr / maxPlanMrr) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </PageBody>
    </>
  );
}
