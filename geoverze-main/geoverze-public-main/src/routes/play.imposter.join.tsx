import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/play/imposter/join")({
  beforeLoad: () => {
    throw redirect({ to: "/play/geosus/join", replace: true });
  },
});