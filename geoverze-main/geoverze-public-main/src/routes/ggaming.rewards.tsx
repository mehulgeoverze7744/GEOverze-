import { createFileRoute, redirect } from "@tanstack/react-router";

/** Legacy Ggaming catalogue — rewards live on the profile tab. */
export const Route = createFileRoute("/ggaming/rewards")({
  beforeLoad: () => {
    throw redirect({
      to: "/quiz-history-and-rewards",
      search: { tab: "rewards" },
      replace: true,
    });
  },
});
