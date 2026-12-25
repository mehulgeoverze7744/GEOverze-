import { createFileRoute, redirect } from "@tanstack/react-router";

/** Progression content now lives on Credit History. */
export const Route = createFileRoute("/ggaming/progression")({
  beforeLoad: () => {
    throw redirect({
      to: "/ggaming/credit-history",
      replace: true,
    });
  },
});
