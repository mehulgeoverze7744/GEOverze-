import { createFileRoute } from "@tanstack/react-router";

import { CommunityHome } from "@/features/community";
import { buildPublicPageHead } from "@/lib/seo";

export const Route = createFileRoute("/community/")({
  head: () => buildPublicPageHead("community"),
  component: CommunityHome,
});
