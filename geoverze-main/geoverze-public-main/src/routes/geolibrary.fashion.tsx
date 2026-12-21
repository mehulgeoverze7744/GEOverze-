import { createFileRoute } from "@tanstack/react-router";

import { LibraryFashionHome } from "@/features/library/components/LibraryFashionHome";

export const Route = createFileRoute("/geolibrary/fashion")({
  head: () => ({
    meta: [
      { title: "Fashion — GVRZE Library" },
      {
        name: "description",
        content:
          "Fashion is more than what you wear. Streetwear, digital culture and the creative forces shaping what comes next — from GVRZE Studio.",
      },
      { property: "og:title", content: "Fashion — GVRZE Library" },
      {
        property: "og:description",
        content:
          "From streetwear movements to digital culture, discover the trends, identities and creative forces shaping what comes next.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/geolibrary/fashion" },
      {
        property: "og:image",
        content: "https://gvrze.com/assets/geolibrary/fashion/fashion-hero.jpg",
      },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/geolibrary/fashion" }],
  }),
  component: LibraryFashionHome,
});
