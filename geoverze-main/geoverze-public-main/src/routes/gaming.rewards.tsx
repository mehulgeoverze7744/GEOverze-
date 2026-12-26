import { createFileRoute, redirect } from "@tanstack/react-router";

/** Legacy Gaming catalogue — rewards live on the profile tab. */
export const Route = createFileRoute("/gaming/rewards")({
  beforeLoad: () => {
    throw redirect({
      to: "/quiz-history-and-rewards",
      search: { tab: "rewards" },
      replace: true,
    });
  },
});
