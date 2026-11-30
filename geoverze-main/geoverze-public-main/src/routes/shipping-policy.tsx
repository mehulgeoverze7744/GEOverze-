import { createFileRoute } from "@tanstack/react-router";

import { LegalPageView } from "@/features/legal/components/LegalPageView";
import { shippingSections } from "@/features/legal/content/shipping";
import { legalHead } from "@/features/legal/legal-head";

const title = "Shipping Policy";
const description =
  "India-only Gstore delivery, processing, charges, Shiprocket tracking, and address responsibilities.";

export const Route = createFileRoute("/shipping-policy")({
  head: () => legalHead(title, description, "/shipping-policy"),
  component: ShippingPolicyPage,
});

function ShippingPolicyPage() {
  return (
    <LegalPageView
      path="/shipping-policy"
      title={title}
      description="Physical Gstore orders: India-only shipping, processing, courier fulfilment, and tracking."
      sections={shippingSections}
    />
  );
}
