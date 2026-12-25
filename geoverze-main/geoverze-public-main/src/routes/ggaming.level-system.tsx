import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ggaming/level-system")({
  beforeLoad: () => {
    throw redirect({ to: "/ggaming/credit-history" });
  },
  component: () => null,
});
