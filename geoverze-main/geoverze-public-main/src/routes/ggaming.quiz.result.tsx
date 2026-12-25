import { createFileRoute } from "@tanstack/react-router";

import { QuizResultScreen } from "@/features/quiz";

export const Route = createFileRoute("/ggaming/quiz/result")({
  validateSearch: (search: Record<string, unknown>) => ({
    quiz: typeof search["quiz"] === "string" ? (search["quiz"] as string) : undefined,
    attempt: typeof search["attempt"] === "string" ? (search["attempt"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Quiz Result — GVRZE" },
      {
        name: "description",
        content:
          "Your GVRZE quiz summary: score, accuracy, streaks, time and rewards, with a full answer review.",
      },
      { property: "og:title", content: "Quiz Result — GVRZE" },
      {
        property: "og:description",
        content: "Score, accuracy, streaks and rewards from your GVRZE quiz run.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: QuizResultScreen,
});
