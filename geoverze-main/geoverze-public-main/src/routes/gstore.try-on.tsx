import { createFileRoute, redirect, useSearch } from "@tanstack/react-router";

import { gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { SF_FONTS_HREF } from "@/features/store/storefront/storefront-assets";
import { ENABLE_TRY_ON_STUDIO } from "@/features/store/tryon/tryOnFlags";
import { TryOnStudio } from "@/features/store/tryon/TryOnStudio";

const seo = gstoreHeadExtras("/gstore/try-on");

export const Route = createFileRoute("/gstore/try-on")({
  beforeLoad: () => {
    if (!ENABLE_TRY_ON_STUDIO) {
      throw redirect({ to: "/gstore", replace: true });
    }
  },
  head: () => ({
    meta: [
      { title: "Try-On Studio — Gstore | GVRZE" },
      {
        name: "description",
        content:
          "Preview GVRZE T-shirts on the studio model. Select a design, colour and size, then add it to your cart.",
      },
      { property: "og:title", content: "Try-On Studio — Gstore | GVRZE" },
      {
        property: "og:description",
        content: "See GVRZE T-shirts on the studio model before you buy.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
      ...seo.meta,
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: SF_FONTS_HREF },
      ...seo.links,
    ],
  }),
  component: TryOnStudioPage,
});

function TryOnStudioPage() {
  const search = useSearch({ strict: false }) as {
    slug?: string;
    color?: string;
    size?: string;
  };
  const extras = {
    ...(typeof search['slug'] === "string" ? { initialSlug: search['slug'] } : {}),
    ...(typeof search['color'] === "string" ? { initialColor: search['color'] } : {}),
    ...(typeof search['size'] === "string" ? { initialSize: search['size'] } : {}),
  };
  return <TryOnStudio mode="page" {...extras} />;
}
