import { Outlet, createFileRoute } from "@tanstack/react-router";

import { SectionNav } from "@/components/shared/section-nav";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "System Settings — GVRZE Admin" },
      {
        name: "description",
        content: "Global configuration, branding, platform rules, security and integrations.",
      },
      { property: "og:title", content: "System Settings — GVRZE Admin" },
      {
        property: "og:description",
        content: "Global configuration, branding, platform rules, security and integrations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsLayout,
});

const sections = [
  { to: "/settings", label: "General", exact: true },
  { to: "/settings/branding", label: "Branding", exact: false },
  { to: "/settings/rules", label: "Platform rules", exact: false },
  { to: "/settings/community", label: "Community", exact: false },
  { to: "/settings/security", label: "Security", exact: false },
  { to: "/settings/integrations", label: "Integrations", exact: false },
] as const;

function SettingsLayout() {
  return (
    <div className="space-y-4">
      <SectionNav ariaLabel="Settings sections" items={sections} />
      <Outlet />
    </div>
  );
}
