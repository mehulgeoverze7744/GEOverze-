import { createFileRoute } from "@tanstack/react-router";

import { parseRoomPlaySearch } from "@/features/play/exit";
import { MultiplayerRoomScreen } from "@/features/multiplayer";

const t = "Multiplayer Room — GVRZE";
const d = "Private GVRZE multiplayer room with lobby, ready states, and synchronized match start.";

export const Route = createFileRoute("/ggaming/multiplayer/room")({
  validateSearch: parseRoomPlaySearch,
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
  component: MultiplayerRoomScreen,
});
