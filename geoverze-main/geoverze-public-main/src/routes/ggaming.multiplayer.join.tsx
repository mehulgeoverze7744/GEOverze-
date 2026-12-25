import { createFileRoute } from "@tanstack/react-router";

import { MultiplayerJoinScreen } from "@/features/multiplayer";

const t = "Join Multiplayer Room — GVRZE";
const d = "Enter a six-character code to join a private GVRZE multiplayer room.";

export const Route = createFileRoute("/ggaming/multiplayer/join")({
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
  component: MultiplayerJoinScreen,
});
