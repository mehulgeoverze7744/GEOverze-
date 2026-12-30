import { Outlet, createFileRoute } from "@tanstack/react-router";

import { SectionNav } from "@/components/shared/section-nav";

export const Route = createFileRoute("/store")({
  head: () => ({
    meta: [
      { title: "GVRZE Store — GVRZE Admin" },
      {
        name: "description",
        content: "Store orders, fulfilment status and merchandise performance.",
      },
      { property: "og:title", content: "GVRZE Store — GVRZE Admin" },
      {
        property: "og:description",
        content: "Store orders, fulfilment status and merchandise performance.",
      },
    ],
  }),
  component: StorePage,
});

const sections = [
  { to: "/store/orders", label: "Orders", exact: false },
  { to: "/store/pending-shipments", label: "Pending Shipments", exact: false },
  { to: "/store", label: "Products", exact: true },
  { to: "/store/shipping-logistics", label: "Shipping Logistics", exact: false },
  { to: "/store/coupons", label: "Coupons", exact: false },
  { to: "/store/redemptions", label: "Credit redemptions", exact: false },
] as const;

function StorePage() {
  return (
    <div className="space-y-4">
      <SectionNav ariaLabel="GVRZE Store sections" items={sections} />
      <Outlet />
    </div>
  );
}
