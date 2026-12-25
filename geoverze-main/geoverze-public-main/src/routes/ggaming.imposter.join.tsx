import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ggaming/imposter/join")({
  beforeLoad: () => {
    throw redirect({ to: "/ggaming/geosus/join", replace: true });
  },
});