import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreOrdersScreen } from "@/features/store/screens/GstoreOrdersScreen";

const seo = gstoreHeadExtras("/gstore/orders", { noindex: true });

export const Route = createFileRoute("/gstore/orders")({
  head: () => ({
    meta: [
      { title: "Orders — Gstore | GVRZE" },
      { name: "description", content: "Your Gstore order and redemption history." },
      { property: "og:title", content: "Orders — Gstore | GVRZE" },
      { property: "og:description", content: "Your Gstore order and redemption history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: GstoreOrdersScreen,
});
