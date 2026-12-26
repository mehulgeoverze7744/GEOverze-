import { createFileRoute } from "@tanstack/react-router";

import { LibraryHome } from "@/features/library";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/glibrary/")({
  head: () =>
    buildPageHead({
      title: "GVRZE Glibrary — Articles, Geography & Culture",
      description:
        "GVRZE Glibrary is the official knowledge hub: long-form articles, curated collections and creator stories on geography, fashion and world culture.",
      pathname: "/glibrary",
      ogDescription:
        "Explore the GVRZE Glibrary — articles and collections from the GVRZE gaming community.",
    }),
  component: LibraryHome,
});
