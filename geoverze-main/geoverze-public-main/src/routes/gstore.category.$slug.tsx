import { createFileRoute } from "@tanstack/react-router";

import { CategoryScreen } from "@/features/store/components/CatalogueScreens";
import { gstoreAbsoluteUrl, gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";

export const Route = createFileRoute("/gstore/category/$slug")({
  head: ({ params }) => {
    const seo = gstoreHeadExtras(`/gstore/category/${params.slug}`);
    const url = gstoreAbsoluteUrl(`/gstore/category/${params.slug}`);
    return {
      meta: [
        { title: "Category — Gstore | GVRZE" },
        { name: "description", content: "Explore a curated Gstore category shelf." },
        { property: "og:title", content: "Category — Gstore | GVRZE" },
        { property: "og:description", content: "Explore a curated Gstore category shelf." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...seo.meta,
      ],
      links: seo.links,
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Gstore", item: gstoreAbsoluteUrl("/gstore") },
              { "@type": "ListItem", position: 2, name: params.slug, item: url },
            ],
          }),
        },
      ],
    };
  },
  component: CategoryScreen,
});
