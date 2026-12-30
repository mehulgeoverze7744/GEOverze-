import { Outlet, createFileRoute } from "@tanstack/react-router";

import { SectionNav } from "@/components/shared/section-nav";

export const Route = createFileRoute("/credits")({
  head: () => ({
    meta: [
      { title: "Credit Management — GVRZE Admin" },
      {
        name: "description",
        content: "GEOcredit ledger, earning rules, manual adjustments and economy analytics.",
      },
      { property: "og:title", content: "Credit Management — GVRZE Admin" },
      { property: "og:description", content: "Ledger, rules, adjustments and credit analytics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreditsLayout,
});

const sections = [
  { to: "/credits", label: "Ledger", exact: true },
  { to: "/credits/rules", label: "Rules", exact: false },
  { to: "/credits/adjustments", label: "Adjustments", exact: false },
  { to: "/credits/analytics", label: "Analytics", exact: false },
] as const;

function CreditsLayout() {
  return (
    <div className="space-y-4">
      <SectionNav ariaLabel="Credit sections" items={sections} />
      <Outlet />
    </div>
  );
}
