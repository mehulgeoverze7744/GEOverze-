import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreOrderConfirmation } from "@/features/store/screens/GstoreOrderConfirmation";

const seo = gstoreHeadExtras("/gstore/order-confirmation", { noindex: true });

export const Route = createFileRoute("/gstore/order-confirmation")({
  head: () => ({
    meta: [
      { title: "Order Confirmed — Gstore | GVRZE" },
      { name: "description", content: "Your Gstore order has been confirmed." },
      { property: "og:title", content: "Order Confirmed — Gstore | GVRZE" },
      { property: "og:description", content: "Your Gstore order has been confirmed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: GstoreOrderConfirmation,
});
