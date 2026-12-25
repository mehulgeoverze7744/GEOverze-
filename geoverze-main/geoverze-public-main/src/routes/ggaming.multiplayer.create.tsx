import { createFileRoute } from "@tanstack/react-router";

import { MultiplayerCreateScreen } from "@/features/multiplayer";
import { parseRoomCreateCategorySearch } from "@/features/play/lib/roomCreateSearch";

const t = "Create Multiplayer Room — GVRZE";
const d = "Browse quiz categories, pick a set and room size, then share your multiplayer room code.";

export const Route = createFileRoute("/ggaming/multiplayer/create")({
  validateSearch: parseRoomCreateCategorySearch,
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
  component: MultiplayerCreateScreen,
});
