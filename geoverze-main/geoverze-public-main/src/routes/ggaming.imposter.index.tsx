import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ggaming/imposter/")({
  beforeLoad: () => {
    throw redirect({ to: "/ggaming/geosus", replace: true });
  },
});