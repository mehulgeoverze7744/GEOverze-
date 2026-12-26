import { createFileRoute } from "@tanstack/react-router";

import { PlayPage } from "@/features/play";
import { buildSectionPageHead } from "@/lib/seo";

export const Route = createFileRoute("/gaming/")({
  head: () => buildSectionPageHead("gaming"),
  component: PlayPage,
});
