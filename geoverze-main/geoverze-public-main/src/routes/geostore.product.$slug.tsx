import { createFileRoute, redirect } from "@tanstack/react-router";

import { ProductScreen } from "@/features/store/components/CatalogueScreens";
import { isBasicsCompositeParentSlug } from "@/features/store/data/catalogAvailability";
import { rewardShelfImageForSlug } from "@/features/store/data/productImages";
import { productBySlug } from "@/features/store/data/products";
import {
  isStorefrontRewardSlug,
  storefrontRewardPageTitle,
} from "@/features/store/data/storefrontRewards";
import { basicsParentPdpRedirectSlug } from "@/features/store/storefront/storefront-basics-color-variants";
import {
  STOREFRONT_TEE_SLUG_ALIASES,
  storefrontTeeById,
} from "@/features/store/storefront/storefront-product-data";

/** Build product-specific SEO meta when the slug is known at route-eval time. */
function buildProductMeta(slug: string) {
  const reward = productBySlug(slug);
  if (reward && isStorefrontRewardSlug(slug)) {
    const title = `${storefrontRewardPageTitle(reward)} — Gstore | GVRZE`;
    const description = (reward.description || reward.tagline).slice(0, 160);
    const image = rewardShelfImageForSlug(slug)?.src;
    return [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      ...(image
        ? [
            { property: "og:image", content: image },
            { name: "twitter:image", content: image },
          ]
        : []),
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ];
  }

  const tee = storefrontTeeById(slug);
  if (tee) {
    const title = `${tee.name} — Gstore | GVRZE`;
    const description = tee.description.slice(0, 160);
    const image = tee.gallery?.[0]?.src ?? tee.image.src;
    return [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: image },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ];
  }
  return [
    { title: "Product — Gstore | GVRZE" },
    { name: "description", content: "Product details, variants and pricing in the Gstore." },
    { property: "og:title", content: "Product — Gstore | GVRZE" },
    {
      property: "og:description",
      content: "Product details, variants and pricing in the Gstore.",
    },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

export const Route = createFileRoute("/geostore/product/$slug")({
  beforeLoad: ({ params }) => {
    const canonical = STOREFRONT_TEE_SLUG_ALIASES[params.slug];
    if (canonical) {
      throw redirect({
        to: "/geostore/product/$slug",
        params: { slug: canonical },
        replace: true,
      });
    }
    if (isBasicsCompositeParentSlug(params.slug)) {
      const parent = storefrontTeeById(params.slug);
      if (parent) {
        const variantSlug = basicsParentPdpRedirectSlug(params.slug, parent);
        if (variantSlug) {
          throw redirect({
            to: "/geostore/product/$slug",
            params: { slug: variantSlug },
            replace: true,
          });
        }
      }
    }
  },
  head: ({ params }) => ({
    meta: buildProductMeta(params.slug),
  }),
  component: ProductScreen,
});
