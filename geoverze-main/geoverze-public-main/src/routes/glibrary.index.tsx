import { createFileRoute } from "@tanstack/react-router";

import { LibraryHome } from "@/features/library";
import { buildSectionPageHead } from "@/lib/seo";

export const Route = createFileRoute("/glibrary/")({
  head: () => buildSectionPageHead("glibrary"),
  component: LibraryHome,
});
