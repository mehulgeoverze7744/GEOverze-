import { createFileRoute } from "@tanstack/react-router";

import { CreditsInformationPage } from "@/features/credits";

export const Route = createFileRoute("/credits")({
  head: () => ({
    meta: [
      { title: "GVRZE Credits — Play. Earn. Unlock more." },
      {
        name: "description",
        content:
          "Learn how GVRZE Credits are earned through PvP, multiplayer, quizzes and membership — and how to spend them in Gstore.",
      },
      { property: "og:title", content: "GVRZE Credits — Play. Earn. Unlock more." },
      {
        property: "og:description",
        content:
          "How to earn and use GVRZE Credits across gameplay and Gstore.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/credits" },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/credits" }],
  }),
  component: CreditsInformationPage,
});