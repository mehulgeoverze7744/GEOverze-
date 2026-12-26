import { createFileRoute } from "@tanstack/react-router";

import { ContactPage } from "@/features/marketing";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () =>
    buildPageHead({
      title: "Contact GVRZE — Support, Press & Partnerships",
      description:
        "Contact the GVRZE team for support, press, partnerships and institutional access. Official GVRZE contact at gvrze.com.",
      pathname: "/contact",
    }),
  component: ContactPage,
});
