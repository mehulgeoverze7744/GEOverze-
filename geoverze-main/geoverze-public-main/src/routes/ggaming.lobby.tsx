import { createFileRoute, redirect } from "@tanstack/react-router";

import { LobbyScreen } from "@/features/matchmaking";
import { isGameModeAvailable } from "@/features/play/data/gameModes";

const t = "Game Lobby — GVRZE";
const d =
  "The GVRZE pre-game room: confirm the set, review the rules and ready up for the round.";

export const Route = createFileRoute("/ggaming/lobby")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: typeof search["mode"] === "string" ? (search["mode"] as string) : undefined,
    quiz: typeof search["quiz"] === "string" ? (search["quiz"] as string) : undefined,
  }),
  beforeLoad: ({ search }) => {
    const mode = search["mode"];
    if (typeof mode === "string" && !isGameModeAvailable(mode)) {
      throw redirect({ to: "/ggaming" });
    }
  },
  head: () => ({
    meta: [
      { title: t },
      { name: "description", content: d },
      { property: "og:title", content: t },
      { property: "og:description", content: d },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LobbyScreen,
});
