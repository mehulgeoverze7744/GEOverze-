import { isStorefrontDiscoverableSlug } from "../data/catalogAvailability.ts";
import { STOREFRONT_TEES, type StorefrontTeeProduct } from "./storefront-product-data.ts";

/**
 * Figma Frame 11 thumbnail order (EDEN slot uses TERRA while Eden is unlisted).
 * Remaining live catalogue tees fill any gaps when a featured slug is in the bag.
 */
export const CART_DRAWER_FEATURED_SLUGS = [
  "eclipse",
  "cherry-blossom-tshirt",
  "golden-arc-tshirt",
  "ignite",
  "orbit-tshirt",
] as const;

export const CART_DRAWER_RECOMMENDED_COUNT = 5;

export function cartDrawerRecommendedTees(
  excludeSlugs: readonly string[] = [],
  count: number = CART_DRAWER_RECOMMENDED_COUNT,
): StorefrontTeeProduct[] {
  const excluded = new Set(excludeSlugs);
  const byId = new Map(STOREFRONT_TEES.map((tee) => [tee.id, tee]));
  const picked: StorefrontTeeProduct[] = [];
  const seen = new Set<string>();

  const consider = (id: string) => {
    if (picked.length >= count || excluded.has(id) || seen.has(id)) return;
    if (!isStorefrontDiscoverableSlug(id)) return;
    const tee = byId.get(id);
    if (!tee?.image.src) return;
    seen.add(id);
    picked.push(tee);
  };

  for (const id of CART_DRAWER_FEATURED_SLUGS) consider(id);
  for (const tee of STOREFRONT_TEES) consider(tee.id);
  return picked;
}
