import { createFileRoute } from "@tanstack/react-router";

import { gstoreAbsoluteUrl, gstoreHeadExtras } from "@/features/store/lib/gstoreStorefrontPath";
import { GvrzeStorefront } from "@/features/store/storefront/GvrzeStorefront";
import { SF_FONTS_HREF, SF_HERO_PICTURE } from "@/features/store/storefront/storefront-assets";

const seo = gstoreHeadExtras("/gstore");

export const Route = createFileRoute("/gstore/")({
  head: () => ({
    meta: [
      { title: "Gstore — GVRZE" },
      {
        name: "description",
        content: "Redeem credits, unlock digital packs and shop GVRZE merchandise.",
      },
      { property: "og:title", content: "Gstore — GVRZE" },
      {
        property: "og:description",
        content: "Redeem credits, unlock digital packs and shop GVRZE merchandise.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...seo.meta,
    ],
    // Storefront typography (Montserrat + Inter) loads only with this route.
    links: [
      {
        rel: "preload",
        as: "image",
        href: SF_HERO_PICTURE.preload.href,
        type: SF_HERO_PICTURE.preload.type,
        imageSrcSet: SF_HERO_PICTURE.preload.imageSrcSet,
        imageSizes: SF_HERO_PICTURE.preload.imageSizes,
        fetchPriority: "high",
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: SF_FONTS_HREF },
      ...seo.links,
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Store",
          name: "Gstore",
          url: gstoreAbsoluteUrl("/gstore"),
          parentOrganization: {
            "@type": "Organization",
            name: "GVRZE",
            url: "https://gvrze.com",
          },
        }),
      },
    ],
  }),
  component: GvrzeStorefront,
});
