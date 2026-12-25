import { createFileRoute } from "@tanstack/react-router";

import { CreatorsScreen } from "@/features/library";

export const Route = createFileRoute("/glibrary/creators/")({
  head: () => ({
    meta: [
      { title: "Creators — Glibrary" },
      {
        name: "description",
        content:
          "GVRZE Studio is the official editorial team behind Glibrary, based in Mumbai, India.",
      },
      { property: "og:title", content: "Creators — Glibrary" },
      {
        property: "og:description",
        content: "GVRZE Studio, the official creator of Glibrary.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/glibrary/creators" },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/glibrary/creators" }],
  }),
  component: CreatorsScreen,
});
