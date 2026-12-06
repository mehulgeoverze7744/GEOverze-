import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreAdminScreen } from "@/features/store/screens/GstoreAdminScreen";

const seo = gstoreHeadExtras("/gstore/admin", { noindex: true });

export const Route = createFileRoute("/gstore/admin")({
  head: () => ({
    meta: [{ title: "Gstore admin — GVRZE" }, ...seo.meta],
    links: seo.links,
  }),
  component: GstoreAdminScreen,
});
