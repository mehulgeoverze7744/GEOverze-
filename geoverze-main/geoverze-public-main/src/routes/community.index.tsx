import { createFileRoute } from "@tanstack/react-router";

import { CommunityHome } from "@/features/community";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/community/")({
  head: () =>
    buildPageHead({
      title: "GVRZE Community — Geography Discussions & Social Feed",
      description:
        "Join the GVRZE gaming community: share geography discoveries, vote in polls, celebrate streaks and connect with explorers worldwide.",
      pathname: "/community",
    }),
  component: CommunityHome,
});
