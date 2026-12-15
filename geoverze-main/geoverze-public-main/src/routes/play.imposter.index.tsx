import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/play/imposter/")({
  beforeLoad: () => {
    throw redirect({ to: "/play/geosus", replace: true });
  },
});