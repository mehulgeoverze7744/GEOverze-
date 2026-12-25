import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ggaming/imposter/create")({
  beforeLoad: () => {
    throw redirect({ to: "/ggaming/geosus/create", replace: true });
  },
});