import { Outlet, createFileRoute } from "@tanstack/react-router";

import { SectionNav } from "@/components/shared/section-nav";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — GVRZE Admin" },
      {
        name: "description",
        content: "Executive KPIs and business intelligence across every GVRZE module.",
      },
      { property: "og:title", content: "Analytics — GVRZE Admin" },
      {
        property: "og:description",
        content: "Executive KPIs and business intelligence across every GVRZE module.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AnalyticsLayout,
});

const sections = [
  { to: "/analytics", label: "Executive overview", exact: true },
  { to: "/analytics/reports", label: "Business intelligence", exact: false },
] as const;

function AnalyticsLayout() {
  return (
    <div className="space-y-4">
      <SectionNav ariaLabel="Analytics sections" items={sections} />
      <Outlet />
    </div>
  );
}
