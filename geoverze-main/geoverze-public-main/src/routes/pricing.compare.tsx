import { createFileRoute } from "@tanstack/react-router";

import { ComparePlansScreen } from "@/features/pricing";
import { buildPublicPageHead } from "@/lib/seo";

export const Route = createFileRoute("/pricing/compare")({
  head: () => buildPublicPageHead("pricingCompare"),
  component: ComparePlansScreen,
});
