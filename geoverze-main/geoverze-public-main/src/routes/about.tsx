import { createFileRoute } from "@tanstack/react-router";

import { AboutPage } from "@/features/marketing";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    buildPageHead({
      title: "About GVRZE — Gaming, Streetwear & Geography Culture",
      description:
        "Learn about GVRZE, the independent brand behind GVRZE gaming, GVRZE streetwear and the Glibrary — built to make exploring Earth feel cinematic.",
      pathname: "/about",
    }),
  component: AboutPage,
});
