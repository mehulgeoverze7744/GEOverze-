import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreOrderLookupScreen } from "@/features/store/screens/GstoreOrderLookupScreen";

const seo = gstoreHeadExtras("/gstore/order-lookup", { noindex: true });

export const Route = createFileRoute("/gstore/order-lookup")({
  head: () => ({
    meta: [
      { title: "Order lookup — Gstore | GVRZE" },
      { name: "description", content: "Look up a Gstore order with your order number." },
      { property: "og:title", content: "Order lookup — Gstore | GVRZE" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: GstoreOrderLookupScreen,
});
