/**
 * Gstore catalogue availability — one place for retired SKUs, lookbook
 * (Coming Soon) categories, and purchase locks.
 *
 * Records stay in the catalogue so lookbook items can be restored later.
 * Retired SKUs stay in data for historical orders but are removed from every
 * public surface (browse, search, related, PDPs, checkout).
 */
import type { StoreCategoryId } from "./taxonomy";
import { OBSOLETE_CATALOG_SLUGS } from "./obsoleteCatalogSlugs.ts";
import { BASICS_MULTI_COLOR_PARENT_SLUGS } from "../storefront/storefront-basics-color-variants.ts";

const BASICS_PARENT_SLUG_SET = new Set<string>(BASICS_MULTI_COLOR_PARENT_SLUGS);

/** Composite BASICS parent SKUs — unlisted; colour variants are sold separately. */
export function isBasicsCompositeParentSlug(slug: string): boolean {
  return BASICS_PARENT_SLUG_SET.has(slug);
}

/**
 * Listed storefront prizes that must stay unclaimable until we flip this
 * set (and the matching store_products.availability metadata) explicitly.
 */
export const GTA_VI_REWARD_SLUG = "gta-vi";
export const GTA_VI_REWARD_CREDITS = 3_000;
export const COMING_SOON_REWARD_SLUGS = new Set([GTA_VI_REWARD_SLUG]);

export function isComingSoonRewardSlug(slug: string): boolean {
  return COMING_SOON_REWARD_SLUGS.has(slug);
}

/** Server + presentation gate for place_credit_order. Coming-soon prizes stay unpurchasable. */
export function isCatalogueRewardPurchasable(
  row: { slug: string; active: boolean; fulfillment_type: string },
  presentation?: { comingSoon?: boolean } | null,
): boolean {
  if (isComingSoonRewardSlug(row.slug) || presentation?.comingSoon) return false;
  return row.active && row.fulfillment_type === "digital";
}

export function comingSoonRewardPurchaseMessage(slug?: string): string | null {
  if (!slug || !isComingSoonRewardSlug(slug)) return null;
  return "This reward is coming soon and cannot be claimed yet.";
}

/** Permanently removed from the live Gstore — no listings, search, or PDPs. */
const CORE_RETIRED_PRODUCT_SLUGS = [
  "flag-sticker-pack",
  "continent-sticker-set",
  "midnight-black-tshirt",
  "vintage-expedition-sticker-collection",
  "the-explorers-trail",
  "beyond-the-horizon",
  "the-atlas-archive",
  "the-cartographers-collection",
  "theme-deep-space",
  "theme-sandstone",
  "avatar-navigator",
  "avatar-astronomer",
] as const;

export const RETIRED_PRODUCT_SLUGS = new Set<string>([
  ...CORE_RETIRED_PRODUCT_SLUGS,
  ...OBSOLETE_CATALOG_SLUGS,
]);

/**
 * Live sticker packs. They are merchandised on the Accessories shelf and
 * priced under `accessories`, but they stay shoppable.
 */
export const ACCESSORIES_STICKER_SLUGS = [
  "different-by-default",
  "off-the-map",
  "main-character-energy",
  "the-random-archive",
] as const;

export const SHOPPABLE_STICKER_SLUGS = new Set<string>(ACCESSORIES_STICKER_SLUGS);

/**
 * Hidden from customer storefront listings, search, related items, and PDPs.
 * Product records, assets, and pricing stay in the catalogue for admin and restore.
 */
/** Customer storefront off — remove a slug here to re-publish. */
/** PRIME ivory/cream EDEN tee — restore by removing slug from this list. */
export const EDEN_TEE_PRODUCT_SLUG = "eden" as const;

export const TEMPORARILY_UNLISTED_PRODUCT_SLUGS = [
  EDEN_TEE_PRODUCT_SLUG,
  "old-world-mug",
  "expedition-enamel-mug",
  "desk-globe-mini",
  "explore-the-unknown",
  "field-notebook",
  "crystal-earth-globe",
  "vintage-world-globe",
  "orbital-horizon-mug",
  "celestial-meridian-mug",
  "terra-contour-mug",
  "cartographer-cap",
  "polar-beanie",
  "bronze-world-map-poster",
  "night-sky-poster",
  "tectonic-plates-poster",
] as const;

export const STOREFRONT_UNLISTED_PRODUCT_SLUGS = new Set<string>(TEMPORARILY_UNLISTED_PRODUCT_SLUGS);

/** @deprecated Use STOREFRONT_UNLISTED_PRODUCT_SLUGS */
export const LISTING_HIDDEN_PRODUCT_SLUGS = STOREFRONT_UNLISTED_PRODUCT_SLUGS;

export function isStorefrontUnlistedSlug(slug: string): boolean {
  return STOREFRONT_UNLISTED_PRODUCT_SLUGS.has(slug);
}

/**
 * Hidden from browse, search, recommendations and category grids only.
 * Product pages stay reachable at `/gstore/product/{slug}`; purchase is blocked
 * server-side. Remove a slug here to put it back on the shelf.
 */
export const TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS = [
  "monogram-starlight",
  "monogram-espresso",
] as const;

export const STOREFRONT_DISCOVERY_HIDDEN_SLUGS = new Set<string>(
  TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS,
);

export function isStorefrontDiscoveryHiddenSlug(slug: string): boolean {
  return STOREFRONT_DISCOVERY_HIDDEN_SLUGS.has(slug);
}

/** Public shelves and discovery APIs — not the same as PDP availability. */
export function isStorefrontDiscoverableSlug(slug: string): boolean {
  if (isRetiredProductSlug(slug)) return false;
  if (isStorefrontUnlistedSlug(slug)) return false;
  if (isStorefrontDiscoveryHiddenSlug(slug)) return false;
  if (isBasicsCompositeParentSlug(slug)) return false;
  return true;
}

/**
 * Accessory merch that is lookbook-only (blurred Coming Soon).
 * Stickers use category `stickers`, so they stay shoppable.
 * Hoodies are tracked separately so their existing Coming Soon page is unchanged.
 */
export const ACCESSORY_LOOKBOOK_CATEGORY_IDS: ReadonlySet<StoreCategoryId> = new Set([
  "accessories",
  "caps",
  "mugs",
  "posters",
]);

export const LOOKBOOK_CATEGORY_IDS: ReadonlySet<StoreCategoryId> = new Set([
  "hoodies",
  ...ACCESSORY_LOOKBOOK_CATEGORY_IDS,
]);

/** Individual accessory SKUs kept in the catalogue as Coming Soon lookbook. */
export const LOOKBOOK_PRODUCT_SLUGS = new Set([
  "crystal-earth-globe",
  "vintage-world-globe",
  "blue-ocean-globe",
  "field-notebook",
  "desk-globe-mini",
]);

/** Back-compat alias used by accessories merchandising. */
export const ACCESSORIES_LOOKBOOK_SLUGS = LOOKBOOK_PRODUCT_SLUGS;

export function isRetiredProductSlug(slug: string): boolean {
  return RETIRED_PRODUCT_SLUGS.has(slug);
}

export function isShopableStickerSlug(slug: string): boolean {
  return SHOPPABLE_STICKER_SLUGS.has(slug);
}

export function isLookbookCategory(category: string): boolean {
  return LOOKBOOK_CATEGORY_IDS.has(category as StoreCategoryId);
}

export function isAccessoryLookbookCategory(category: string): boolean {
  return ACCESSORY_LOOKBOOK_CATEGORY_IDS.has(category as StoreCategoryId);
}

export function isAccessoriesLookbook(slug: string): boolean {
  return LOOKBOOK_PRODUCT_SLUGS.has(slug);
}

export function isLookbookProduct(product: {
  slug: string;
  category: string;
  comingSoon?: boolean;
}): boolean {
  if (isRetiredProductSlug(product.slug)) return false;
  if (isComingSoonRewardSlug(product.slug)) return false;
  if (isShopableStickerSlug(product.slug) || product.category === "stickers") {
    return Boolean(product.comingSoon);
  }
  if (product.comingSoon) return true;
  if (isLookbookCategory(product.category)) return true;
  return LOOKBOOK_PRODUCT_SLUGS.has(product.slug);
}

export function isPurchaseLockedProduct(product: {
  slug: string;
  category: string;
  comingSoon?: boolean;
}): boolean {
  return (
    isRetiredProductSlug(product.slug) ||
    isStorefrontUnlistedSlug(product.slug) ||
    isStorefrontDiscoveryHiddenSlug(product.slug) ||
    isComingSoonRewardSlug(product.slug) ||
    isLookbookProduct(product)
  );
}

/**
 * Checkout / cart eligibility.
 *
 * Price-catalog categories are not always the same as Product.category
 * (live stickers are priced under `accessories`), so stickers are allowed
 * by slug before accessory lookbook categories are locked.
 */
export function isSlugAvailableForSale(slug: string, priceCategory?: string): boolean {
  if (isRetiredProductSlug(slug)) return false;
  if (isStorefrontUnlistedSlug(slug)) return false;
  if (isStorefrontDiscoveryHiddenSlug(slug)) return false;
  if (isComingSoonRewardSlug(slug)) return false;
  if (isShopableStickerSlug(slug)) return true;
  if (LOOKBOOK_PRODUCT_SLUGS.has(slug)) return false;
  if (priceCategory && isLookbookCategory(priceCategory)) return false;
  return true;
}

export function isCartLinePurchaseLocked(line: { slug: string; category: string }): boolean {
  if (isRetiredProductSlug(line.slug)) return true;
  if (isStorefrontUnlistedSlug(line.slug)) return true;
  if (isStorefrontDiscoveryHiddenSlug(line.slug)) return true;
  if (isComingSoonRewardSlug(line.slug)) return true;
  if (isShopableStickerSlug(line.slug)) return false;
  if (LOOKBOOK_PRODUCT_SLUGS.has(line.slug)) return true;
  return isLookbookCategory(line.category);
}
