import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreMyProfileScreen } from "@/features/store/screens/GstoreMyProfileScreen";

const seo = gstoreHeadExtras("/gstore/account/profile", { noindex: true });

export const Route = createFileRoute("/gstore/account_/profile")({
  head: () => ({
    meta: [
      { title: "My Profile — Gstore | GVRZE" },
      { name: "description", content: "View and update your Gstore profile." },
      { property: "og:title", content: "My Profile — Gstore | GVRZE" },
      { property: "og:description", content: "View and update your Gstore profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: GstoreMyProfileScreen,
});
