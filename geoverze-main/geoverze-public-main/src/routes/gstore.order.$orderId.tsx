import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreOrderDetailScreen } from "@/features/store/screens/GstoreOrderDetailScreen";

type OrderDetailSearch = {
  guest_token?: string;
};

export const Route = createFileRoute("/gstore/order/$orderId")({
  validateSearch: (search: Record<string, unknown>): OrderDetailSearch => ({
    guest_token:
      typeof search.guest_token === "string" && search.guest_token.trim()
        ? search.guest_token.trim()
        : undefined,
  }),
  head: ({ params }) => {
    const seo = gstoreHeadExtras(`/gstore/order/${params.orderId}`, { noindex: true });
    return {
      meta: [
        { title: "Order Details — Gstore | GVRZE" },
        { name: "description", content: "View your Gstore order details." },
        { property: "og:title", content: "Order Details — Gstore | GVRZE" },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...seo.meta,
      ],
      links: seo.links,
    };
  },
  component: GstoreOrderDetailScreen,
});
