import { createFileRoute } from "@tanstack/react-router";

import { LibraryHome } from "@/features/library";

export const Route = createFileRoute("/glibrary/")({
  head: () => ({
    meta: [
      { title: "Glibrary — Explore the world beyond quizzes" },
      {
        name: "description",
        content:
          "The Glibrary is GVRZE's knowledge centre: articles, curated collections and creator writing on countries, capitals, rivers, mountains and heritage.",
      },
      { property: "og:title", content: "Glibrary — Explore the world beyond quizzes" },
      {
        property: "og:description",
        content: "Articles, collections and creator writing across the whole planet.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/glibrary" },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/glibrary" }],
  }),
  component: LibraryHome,
});
