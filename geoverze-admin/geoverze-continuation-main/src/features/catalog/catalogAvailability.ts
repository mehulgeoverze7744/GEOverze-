/**
 * Shared retired-catalogue gate for Admin + storefront parity (no second catalogue).
 */
import { OBSOLETE_CATALOG_SLUGS } from "./obsoleteCatalogSlugs";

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

/** Monogram colourways: discovery-hidden on the storefront, still legitimate in admin. */
export const PRESERVED_DISCOVERY_HIDDEN_SLUGS = new Set([
  "monogram-starlight",
  "monogram-espresso",
]);

export function isRetiredProductSlug(slug: string): boolean {
  return RETIRED_PRODUCT_SLUGS.has(slug);
}

/** Credit-store (`store_products`) rows that belong on admin product / reward surfaces. */
export function isAdminLegitimateStoreProductSlug(slug: string): boolean {
  return !isRetiredProductSlug(slug);
}

export function filterLegitimateStoreProductRows<T extends { slug: string }>(rows: T[]): T[] {
  return rows.filter((row) => isAdminLegitimateStoreProductSlug(row.slug));
}