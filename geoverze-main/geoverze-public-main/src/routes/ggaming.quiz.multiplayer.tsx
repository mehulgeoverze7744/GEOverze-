import { createFileRoute } from "@tanstack/react-router";

import { parseQuizPlaySearch } from "@/features/play/exit";
import { QuizPlayScreen } from "@/features/quiz";

export const Route = createFileRoute("/ggaming/quiz/multiplayer")({
  validateSearch: parseQuizPlaySearch,
  head: () => ({
    meta: [
      { title: "Multiplayer Quiz — GVRZE" },
      {
        name: "description",
        content:
          "Group geography rounds in GVRZE. The question engine is live; rooms and live scoreboards are in development.",
      },
      { property: "og:title", content: "Multiplayer Quiz — GVRZE" },
      {
        property: "og:description",
        content: "Group geography rounds inside the GVRZE universe.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <QuizPlayScreen mode="multiplayer" from="/ggaming/quiz/multiplayer" />,
});
