import { Outlet, createFileRoute } from "@tanstack/react-router";

import { PageShell } from "@/components/layout/PageShell";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <PageShell>
      <Outlet />
    </PageShell>
  );
}
