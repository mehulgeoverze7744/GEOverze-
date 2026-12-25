import { createFileRoute } from "@tanstack/react-router";

import { LibraryFashionHome } from "@/features/library/components/LibraryFashionHome";

export const Route = createFileRoute("/glibrary/fashion")({
  head: () => ({
    meta: [
      { title: "Fashion — Glibrary" },
      {
        name: "description",
        content:
          "Fashion is more than what you wear. Streetwear, digital culture and the creative forces shaping what comes next — from GVRZE Studio.",
      },
      { property: "og:title", content: "Fashion — Glibrary" },
      {
        property: "og:description",
        content:
          "From streetwear movements to digital culture, discover the trends, identities and creative forces shaping what comes next.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/glibrary/fashion" },
      {
        property: "og:image",
        content: "https://gvrze.com/assets/geolibrary/fashion/fashion-hero.jpg",
      },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/glibrary/fashion" }],
  }),
  component: LibraryFashionHome,
});
