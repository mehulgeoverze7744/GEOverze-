import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/play/imposter/create")({
  beforeLoad: () => {
    throw redirect({ to: "/play/geosus/create", replace: true });
  },
});