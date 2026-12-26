import { createFileRoute } from "@tanstack/react-router";

import { PricingPage } from "@/features/pricing";
import { buildSectionPageHead } from "@/lib/seo";

export const Route = createFileRoute("/pricing/")({
  head: () => buildSectionPageHead("pricing"),
  component: PricingPage,
});
