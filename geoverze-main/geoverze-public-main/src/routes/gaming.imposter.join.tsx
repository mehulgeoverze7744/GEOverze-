import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming/imposter/join")({
  beforeLoad: () => {
    throw redirect({ to: "/gaming/geosus/join", replace: true });
  },
});