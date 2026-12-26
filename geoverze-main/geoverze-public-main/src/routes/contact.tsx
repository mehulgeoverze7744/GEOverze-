import { createFileRoute } from "@tanstack/react-router";

import { ContactPage } from "@/features/marketing";
import { buildPublicPageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => buildPublicPageHead("contact"),
  component: ContactPage,
});
