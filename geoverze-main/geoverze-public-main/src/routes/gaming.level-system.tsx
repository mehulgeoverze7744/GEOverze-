import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming/level-system")({
  beforeLoad: () => {
    throw redirect({ to: "/gaming/credit-history" });
  },
  component: () => null,
});
