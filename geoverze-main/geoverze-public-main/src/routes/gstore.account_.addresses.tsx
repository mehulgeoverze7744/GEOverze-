import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreMyAddressesScreen } from "@/features/store/screens/GstoreMyAddressesScreen";

const seo = gstoreHeadExtras("/gstore/account/addresses", { noindex: true });

export const Route = createFileRoute("/gstore/account_/addresses")({
  head: () => ({
    meta: [
      { title: "My Address and Payments — Gstore | GVRZE" },
      { name: "description", content: "Manage your Gstore delivery address and saved payment methods." },
      { property: "og:title", content: "My Address and Payments — Gstore | GVRZE" },
      { property: "og:description", content: "Manage your Gstore delivery address and saved payment methods." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: GstoreMyAddressesScreen,
});
