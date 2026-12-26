import { createFileRoute } from "@tanstack/react-router";

import { PlayPage } from "@/features/play";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/gaming/")({
  head: () =>
    buildPageHead({
      title: "GVRZE Gaming — Let's Play Geography Quizzes & Party Games",
      description:
        "GVRZE gaming is the official play hub: solo geography quizzes, PvP and multiplayer matches, Draw & Guess, GeoSus and a growing GVRZE gaming community.",
      pathname: "/gaming",
      ogDescription:
        "Official GVRZE gaming — quizzes, party games and live geography challenges at gvrze.com.",
    }),
  component: PlayPage,
});
