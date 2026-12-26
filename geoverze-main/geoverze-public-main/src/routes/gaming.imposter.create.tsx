import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming/imposter/create")({
  beforeLoad: () => {
    throw redirect({ to: "/gaming/geosus/create", replace: true });
  },
});