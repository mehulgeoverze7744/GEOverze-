/**
 * Purchasable physical Gstore SKUs (Phase 3A audit). Metadata for admin logistics UI only.
 * Does not affect checkout pricing or catalogue behaviour.
 */

export type ShippingLogisticsCollection = "PRIME" | "BASICS" | "Accessories";

export type PurchasablePhysicalSku = {
  slug: string;
  name: string;
  collection: ShippingLogisticsCollection;
  /** Human-readable variant label (size options or colour). */
  variantsLabel: string;
};

export const ORBIT_CANONICAL_FULFILLMENT_SLUG = "orbit-tshirt" as const;
export const ORBIT_ALIAS_SLUG = "new-age-tshirt" as const;

export const ORBIT_ALIAS_GROUP = [ORBIT_CANONICAL_FULFILLMENT_SLUG, ORBIT_ALIAS_SLUG] as const;

export const BLOOM_SLUG = "cherry-blossom-tshirt" as const;
export const BLOOM_SUSPICIOUS_WEIGHT_G = 5;

/** All purchasable physical SKUs shown in Shipping Logistics (27). */
export const PURCHASABLE_PHYSICAL_SKUS: readonly PurchasablePhysicalSku[] = [
  { slug: "cherry-blossom-tshirt", name: "BLOOM", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  { slug: "continents-tee", name: "Seven Continents Tee", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  {
    slug: "country-silhouette-tee",
    name: "Country Silhouette Tee",
    collection: "PRIME",
    variantsLabel: "Sizes S–XXL",
  },
  {
    slug: "different-by-default",
    name: "DIFFERENT BY DEFAULT",
    collection: "Accessories",
    variantsLabel: "One size (sticker)",
  },
  {
    slug: "earthform-obsidian",
    name: "EARTHFORM — Obsidian",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Obsidian",
  },
  {
    slug: "earthform-umber",
    name: "EARTHFORM — Umber",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Umber",
  },
  { slug: "eclipse", name: "ECLIPSE", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  { slug: "eden", name: "EDEN", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  {
    slug: "flux-crimson",
    name: "FLUX — Crimson",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Crimson",
  },
  {
    slug: "flux-obsidian",
    name: "FLUX — Obsidian",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Obsidian",
  },
  { slug: "golden-arc-tshirt", name: "TERRA", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  { slug: "ignite", name: "IGNITE", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  {
    slug: "latitude-longitude-tee",
    name: "Lat/Long Coordinates Tee",
    collection: "PRIME",
    variantsLabel: "Sizes S–XXL",
  },
  {
    slug: "main-character-energy",
    name: "MAIN CHARACTER ENERGY",
    collection: "Accessories",
    variantsLabel: "One size (sticker)",
  },
  { slug: "meridian-tee", name: "Meridian Tee", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  {
    slug: "monogram-espresso",
    name: "MONOGRAM — Espresso",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Espresso",
  },
  {
    slug: "monogram-starlight",
    name: "MONOGRAM — Starlight",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Starlight",
  },
  {
    slug: ORBIT_ALIAS_SLUG,
    name: "ORBIT (legacy slug)",
    collection: "PRIME",
    variantsLabel: "Sizes S–XXL · alias",
  },
  { slug: "off-the-map", name: "OFF THE MAP", collection: "Accessories", variantsLabel: "One size (sticker)" },
  { slug: ORBIT_CANONICAL_FULFILLMENT_SLUG, name: "ORBIT", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  { slug: "pace", name: "PACE", collection: "PRIME", variantsLabel: "Sizes S–XXL" },
  {
    slug: "the-random-archive",
    name: "THE RANDOM ARCHIVE",
    collection: "Accessories",
    variantsLabel: "One size (sticker)",
  },
  {
    slug: "tshirt-know-the-capital",
    name: "I KNOW THE CAPITAL. YOU KNOW THE VIBES.",
    collection: "PRIME",
    variantsLabel: "Sizes S–XXL",
  },
  {
    slug: "vanta-midnight",
    name: "VANTA — Midnight",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Midnight",
  },
  { slug: "vanta-sage", name: "VANTA — Sage", collection: "BASICS", variantsLabel: "Sizes S–XXL · Sage" },
  {
    slug: "vertical-bordeaux",
    name: "VERTICAL — Bordeaux",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Bordeaux",
  },
  {
    slug: "vertical-pacific-teal",
    name: "VERTICAL — Pacific Teal",
    collection: "BASICS",
    variantsLabel: "Sizes S–XXL · Pacific Teal",
  },
] as const;

export const PURCHASABLE_PHYSICAL_SKU_SLUGS = PURCHASABLE_PHYSICAL_SKUS.map((row) => row.slug);

const catalogBySlug = new Map(PURCHASABLE_PHYSICAL_SKUS.map((row) => [row.slug, row]));

export function catalogMetaForSlug(slug: string): PurchasablePhysicalSku | undefined {
  return catalogBySlug.get(slug);
}

export function isOrbitAliasSlug(slug: string): boolean {
  return (ORBIT_ALIAS_GROUP as readonly string[]).includes(slug);
}

export function orbitPartnerSlug(slug: string): string | null {
  if (slug === ORBIT_CANONICAL_FULFILLMENT_SLUG) return ORBIT_ALIAS_SLUG;
  if (slug === ORBIT_ALIAS_SLUG) return ORBIT_CANONICAL_FULFILLMENT_SLUG;
  return null;
}