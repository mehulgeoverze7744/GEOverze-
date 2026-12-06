import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstorePaymentAdminScreen } from "@/features/store/screens/GstorePaymentAdminScreen";

const seo = gstoreHeadExtras("/gstore/admin/payments", { noindex: true });

export const Route = createFileRoute("/gstore/admin/payments")({
  head: () => ({
    meta: [{ title: "Gstore payments — GVRZE" }, ...seo.meta],
    links: seo.links,
  }),
  component: GstorePaymentAdminScreen,
});
