import { createFileRoute } from "@tanstack/react-router";

import { ImposterJoinScreen } from "@/features/geography-imposter";

const t = "Join Room — GeoSus · GVRZE";
const d = "Enter a room code to join a live GeoSus game.";

export const Route = createFileRoute("/ggaming/geosus/join")({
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
  component: ImposterJoinScreen,
});