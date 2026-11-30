/**
 * Visible Gstore / Profile reward catalogue.
 *
 * Badges, frames and boosts remain in PRODUCTS and store_products for
 * existing entitlements and direct links — they are not listed here.
 */
import { isComingSoonRewardSlug } from "./catalogAvailability";
import { productBySlug, type Product } from "./products";
import { categoryById, type StoreCategory } from "./taxonomy";

export const STOREFRONT_REWARD_SLUGS = ["iphone-duo", "ps5", "gta-vi"] as const;

/** Display order for the Gstore Claim with credits carousel. */
export const STOREFRONT_REWARD_CAROUSEL_ORDER = [
  "ps5",
  "iphone-duo",
  "gta-vi",
] as const satisfies readonly StorefrontRewardSlug[];

export type StorefrontRewardSlug = (typeof STOREFRONT_REWARD_SLUGS)[number];

export const STOREFRONT_REWARD_CATEGORY_IDS = ["prizes", "themes", "avatars"] as const;

export type StorefrontRewardCategoryId = (typeof STOREFRONT_REWARD_CATEGORY_IDS)[number];

export function isStorefrontRewardSlug(slug: string): slug is StorefrontRewardSlug {
  return (STOREFRONT_REWARD_SLUGS as readonly string[]).includes(slug);
}

export function isComingSoonStorefrontReward(slug: string): boolean {
  return isStorefrontRewardSlug(slug) && isComingSoonRewardSlug(slug);
}

/** Card title — short display name for the rewards grid. */
export function storefrontRewardCardTitle(product: Pick<Product, "slug" | "name">): string {
  if (product.slug === "gta-vi") return "GTA VI";
  return product.name;
}

/** Product-page title. GTA VI uses the full game name on the PDP only. */
export function storefrontRewardPageTitle(product: Pick<Product, "slug" | "name">): string {
  if (product.slug === "gta-vi") return "Grand Theft Auto VI";
  return product.name;
}

/** Listed rewards in the Claim with credits carousel order. */
export function listStorefrontRewards<T extends Product>(products: readonly T[]): T[] {
  const bySlug = new Map(
    products
      .filter((product) => isStorefrontRewardSlug(product.slug))
      .map((product) => [product.slug, product] as const),
  );

  return STOREFRONT_REWARD_CAROUSEL_ORDER.flatMap((slug) => {
    const product = bySlug.get(slug);
    return product ? [product] : [];
  });
}

export function isStorefrontRewardCategory(id: string): id is StorefrontRewardCategoryId {
  return (STOREFRONT_REWARD_CATEGORY_IDS as readonly string[]).includes(id);
}

export type StorefrontRewardGroup<T extends Product> = {
  category: StoreCategory;
  products: T[];
};

/** Groups listed rewards by category, categories ordered by highest credit cost. */
export function groupStorefrontRewards<T extends Product>(
  products: readonly T[],
): StorefrontRewardGroup<T>[] {
  const listed = products.filter((product) => isStorefrontRewardSlug(product.slug));

  const ranked = STOREFRONT_REWARD_CATEGORY_IDS.map((id) => {
    const inCategory = listed
      .filter((product) => product.category === id)
      .sort((a, b) => (b.credits ?? 0) - (a.credits ?? 0));
    const maxCredits = inCategory.reduce((max, product) => Math.max(max, product.credits ?? 0), 0);
    return { id, inCategory, maxCredits };
  })
    .filter((group) => group.inCategory.length > 0)
    .sort((a, b) => b.maxCredits - a.maxCredits);

  return ranked.flatMap((group) => {
    const category = categoryById(group.id);
    return category ? [{ category, products: group.inCategory }] : [];
  });
}

/** Static rows to merge when a listed reward is not yet in store_products. */
export function staticStorefrontRewardProducts(): Product[] {
  return STOREFRONT_REWARD_SLUGS.map(productBySlug).filter((product): product is Product =>
    Boolean(product),
  );
}
