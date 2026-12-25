import { createFileRoute } from "@tanstack/react-router";

import { PlayPage } from "@/features/play";

export const Route = createFileRoute("/ggaming/")({
  head: () => ({
    meta: [
      { title: "Ggaming — GVRZE" },
      {
        name: "description",
        content:
          "Timed geography rounds, live trivia and tournaments inside the GVRZE universe. The play module is in development.",
      },
      { property: "og:title", content: "Ggaming — GVRZE" },
      {
        property: "og:description",
        content:
          "Timed geography rounds, live trivia and tournaments inside the GVRZE universe.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/ggaming" },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/ggaming" }],
  }),
  component: PlayPage,
});
