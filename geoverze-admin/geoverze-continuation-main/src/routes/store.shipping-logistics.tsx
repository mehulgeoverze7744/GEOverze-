import { createFileRoute } from "@tanstack/react-router";

import { ShippingLogisticsScreen } from "@/features/commerce/shipping-logistics-screen";

export const Route = createFileRoute("/store/shipping-logistics")({
  head: () => ({
    meta: [
      { title: "GVRZE Store Shipping Logistics — GVRZE Admin" },
      {
        name: "description",
        content:
          "Manage packed weights and parcel dimensions for purchasable GVRZE Store physical products.",
      },
      { property: "og:title", content: "GVRZE Store Shipping Logistics — GVRZE Admin" },
      {
        property: "og:description",
        content: "Catalogue-wide Shiprocket shipping metadata for physical Gstore SKUs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShippingLogisticsScreen,
});