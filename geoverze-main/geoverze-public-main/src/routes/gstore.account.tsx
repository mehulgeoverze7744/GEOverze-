import { createFileRoute } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GstoreAccountGate } from "@/features/store/screens/GstoreAccountGate";

const seo = gstoreHeadExtras("/gstore/account", { noindex: true });

export const Route = createFileRoute("/gstore/account")({
  head: () => ({
    meta: [
      { title: "My Account — Gstore | GVRZE" },
      { name: "description", content: "Sign in or manage your Gstore account." },
      { property: "og:title", content: "My Account — Gstore | GVRZE" },
      { property: "og:description", content: "Sign in or manage your Gstore account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    links: seo.links,
  }),
  component: GstoreAccountGate,
});
