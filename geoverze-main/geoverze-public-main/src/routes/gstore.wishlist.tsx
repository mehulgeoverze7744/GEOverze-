import { createFileRoute } from "@tanstack/react-router";

import { GstoreWishlistScreen } from "@/features/store/screens/GstoreWishlistScreen";
import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";

const seo = gstoreHeadExtras("/gstore/wishlist", { noindex: true });

export const Route = createFileRoute("/gstore/wishlist")({
  head: () => ({
    meta: [
      { title: "Wishlist — Gstore | GVRZE" },
      { name: "description", content: "Items you have saved in the Gstore." },
      { property: "og:title", content: "Wishlist — Gstore | GVRZE" },
      { property: "og:description", content: "Items you have saved in the Gstore." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: GstoreWishlistScreen,
});
