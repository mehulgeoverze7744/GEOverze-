import { createFileRoute } from "@tanstack/react-router";

import { PricingPage } from "@/features/pricing";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/pricing/")({
  head: () =>
    buildPageHead({
      title: "GVRZE Membership & Pricing — Basic, Pro & Explorer Plans",
      description:
        "Compare GVRZE membership plans: Explorer, Basic, Pro and Advance. Unlock gaming allowances, Glibrary access and Gstore perks on the official GVRZE website.",
      pathname: "/pricing",
    }),
  component: PricingPage,
});
