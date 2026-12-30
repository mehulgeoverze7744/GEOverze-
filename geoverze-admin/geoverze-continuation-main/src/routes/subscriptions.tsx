import { Outlet, createFileRoute } from "@tanstack/react-router";

import { SectionNav } from "@/components/shared/section-nav";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({
    meta: [
      { title: "Subscription Management — GVRZE Admin" },
      {
        name: "description",
        content: "Plans, pricing, subscriber directory and recurring revenue for GVRZE.",
      },
      { property: "og:title", content: "Subscription Management — GVRZE Admin" },
      {
        property: "og:description",
        content: "Plans, subscribers, MRR and billing analytics.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubscriptionsLayout,
});

const sections = [
  { to: "/subscriptions", label: "Plans", exact: true },
  { to: "/subscriptions/subscribers", label: "Subscribers", exact: false },
  { to: "/subscriptions/analytics", label: "Analytics", exact: false },
] as const;

function SubscriptionsLayout() {
  return (
    <div className="space-y-4">
      <SectionNav ariaLabel="Subscription sections" items={sections} />
      <Outlet />
    </div>
  );
}
