import { createFileRoute } from "@tanstack/react-router";

import { StoreBrowse } from "@/features/store/components/CatalogueScreens";
import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";

const seo = gstoreHeadExtras("/gstore/browse");

export const Route = createFileRoute("/gstore/browse")({
  head: () => ({
    meta: [
      { title: "Browse — Gstore | GVRZE" },
      {
        name: "description",
        content: "Search and filter the full Gstore catalogue by category and size.",
      },
      { property: "og:title", content: "Browse — Gstore | GVRZE" },
      {
        property: "og:description",
        content: "Search and filter the full Gstore catalogue by category and size.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: StoreBrowse,
});
