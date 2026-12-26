import {
  categoryById,
  categoryLabel,
  type StoreCategoryId,
} from "../data/taxonomy.ts";
import { buildPageHead, breadcrumbJsonLd, webPageJsonLd } from "../../../lib/seo/index.ts";

const CATEGORY_DESCRIPTIONS: Partial<Record<StoreCategoryId, string>> = {
  tshirts:
    "Shop premium graphic T-shirts and unisex streetwear from GVRZE Gstore — designed for everyday wear with geography-inspired artwork.",
  hoodies:
    "Browse GVRZE hoodies and layered streetwear with bold graphics and a relaxed fit.",
  accessories:
    "Explore GVRZE accessories — pins, patches and small goods that complete your streetwear look.",
};

/** Unique Gstore category shelf metadata and JSON-LD. */
export function buildGstoreCategoryHead(slug: string) {
  const category = categoryById(slug as StoreCategoryId);
  const label = category?.label ?? categoryLabel(slug);
  const description =
    CATEGORY_DESCRIPTIONS[slug as StoreCategoryId] ??
    category?.blurb ??
    `Browse ${label} in the GVRZE Gstore — premium streetwear and geography-inspired merchandise.`;
  const pathname = `/gstore/category/${slug}`;
  const title = `${label} | Gstore by GVRZE`;

  return buildPageHead({
    title,
    description,
    pathname,
    jsonLd: [
      webPageJsonLd({ name: label, description, pathname }),
      breadcrumbJsonLd([
        { name: "GVRZE", pathname: "/" },
        { name: "Gstore", pathname: "/gstore" },
        { name: label, pathname },
      ]),
    ],
  });
}