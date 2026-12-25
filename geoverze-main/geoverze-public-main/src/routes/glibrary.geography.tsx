import { createFileRoute } from "@tanstack/react-router";

import { LibraryHome } from "@/features/library";

/** Geography segment — alias of Glibrary home. */
export const Route = createFileRoute("/glibrary/geography")({
  head: () => ({
    meta: [
      { title: "Geography — Glibrary" },
      {
        name: "description",
        content:
          "Glibrary geography: articles, collections and creator writing on countries, capitals, rivers, mountains and heritage.",
      },
      { property: "og:title", content: "Geography — Glibrary" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/glibrary/geography" },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/glibrary" }],
  }),
  component: LibraryHome,
});