import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming/imposter/")({
  beforeLoad: () => {
    throw redirect({ to: "/gaming/geosus", replace: true });
  },
});