import { createFileRoute, redirect } from "@tanstack/react-router";

/** Progression content now lives on Credit History. */
export const Route = createFileRoute("/gaming/progression")({
  beforeLoad: () => {
    throw redirect({
      to: "/gaming/credit-history",
      replace: true,
    });
  },
});
