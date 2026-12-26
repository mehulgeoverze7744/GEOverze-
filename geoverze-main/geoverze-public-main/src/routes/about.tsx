import { createFileRoute } from "@tanstack/react-router";

import { AboutPage } from "@/features/marketing";
import { buildPublicPageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => buildPublicPageHead("about"),
  component: AboutPage,
});
