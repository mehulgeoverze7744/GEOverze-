import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ggaming/imposter/room")({
  validateSearch: (search: Record<string, unknown>) => ({
    room: typeof search["room"] === "string" ? search["room"] : undefined,
    code: typeof search["code"] === "string" ? search["code"] : undefined,
  }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/ggaming/geosus/room",
      search: { room: search.room, code: search.code },
      replace: true,
    });
  },
});