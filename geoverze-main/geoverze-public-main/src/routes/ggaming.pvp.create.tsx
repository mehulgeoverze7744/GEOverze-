import { createFileRoute } from "@tanstack/react-router";

import { PvpCreateScreen } from "@/features/pvp";
import { parseRoomCreateCategorySearch } from "@/features/play/lib/roomCreateSearch";

const t = "Create PvP Room — GVRZE";
const d = "Choose a quiz category, then pick a set to create a private GVRZE PvP room.";

export const Route = createFileRoute("/ggaming/pvp/create")({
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
  component: PvpCreateScreen,
});
