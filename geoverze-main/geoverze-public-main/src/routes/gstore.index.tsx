import { createFileRoute } from "@tanstack/react-router";

import { gstoreAbsoluteUrl } from "@/features/store/lib/gstoreStorefrontPath";
import { GvrzeStorefront } from "@/features/store/storefront/GvrzeStorefront";
import { SF_FONTS_HREF, SF_HERO_PICTURE } from "@/features/store/storefront/storefront-assets";
import { buildPageHead } from "@/lib/seo";

const pageSeo = buildPageHead({
  title: "GVRZE Store — Premium Streetwear & Merch | Gstore",
  description:
    "Shop the GVRZE store for premium streetwear, tees and merch. GVRZE streetwear blends geography culture with limited drops and member rewards on gvrze.com.",
  pathname: "/gstore",
  ogDescription:
    "GVRZE streetwear and merch — browse the official Gstore at gvrze.com.",
});

export const Route = createFileRoute("/gstore/")({
  head: () => ({
    meta: pageSeo.meta,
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
      ...pageSeo.links,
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
