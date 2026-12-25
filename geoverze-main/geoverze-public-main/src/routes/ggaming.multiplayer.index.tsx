import { createFileRoute } from "@tanstack/react-router";

import { MultiplayerHubScreen } from "@/features/multiplayer";

const t = "Multiplayer — GVRZE";
const d = "Create or join a private GVRZE multiplayer room with a six-character room code.";

export const Route = createFileRoute("/ggaming/multiplayer/")({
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
  component: MultiplayerHubScreen,
});
