import { gstEnabled } from "../../../lib/gst/gstEnabled.ts";

/**
 * Server-authoritative Gstore product price catalog.
 *
 * SECURITY: This module is imported by server functions to validate prices.
 * The server NEVER trusts prices sent by the client — it always looks up
 * the price here using the product slug.
 *
 * All prices are in INR minor units (paise). ₹1 = 100 paise.
 *
 * Signature tee list MRPs are GST-inclusive; launch-offer selling prices apply at checkout.
 * PRIME MRP — ₹2,299 (Bloom ₹2,499), launch from ₹1,699; BASICS MRP — ₹1,849 / Monogram & Earthform ₹1,899, launch from ₹1,099 / ₹1,199.
 *
 * HOW TO ADD A NEW PRODUCT:
 *   1. Add the slug → priceMinor entry here.
 *   2. Update the product page / catalogue to match.
 *   3. No other changes required for checkout to work.
 */

/** PRIME collection tees (excl. Bloom) — GST-inclusive list MRP. */
export const GSTORE_PRIME_TEE_PRICE_MINOR = 229_900; // ₹2,299
/** Bloom (cherry-blossom-tshirt) — GST-inclusive MRP (no launch discount). */
export const GSTORE_PRIME_BLOOM_PRICE_MINOR = 249_900; // ₹2,499
/** PRIME launch-offer selling price (excl. Bloom). */
export const GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR = 169_900; // ₹1,699
export const GSTORE_PRIME_TEE_CREDITS = 499;

/** BASICS collection tees (excl. Monogram & Earthform) — GST-inclusive list MRP. */
export const GSTORE_BASICS_TEE_PRICE_MINOR = 184_900; // ₹1,849
/** Monogram & Earthform BASICS tees — GST-inclusive list MRP. */
export const GSTORE_BASICS_MONOGRAM_EARTHFORM_PRICE_MINOR = 189_900; // ₹1,899
/** BASICS launch-offer selling prices (GST-inclusive). */
export const GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR = 109_900; // ₹1,099
export const GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR = 119_900; // ₹1,199
export const GSTORE_BASICS_TEE_CREDITS = 399;

/** Live sticker collections — flat MRP / alternate credits price. */
export const GSTORE_STICKER_PRICE_MINOR = 15_000; // ₹150
export const GSTORE_STICKER_CREDITS = 150;

export const GSTORE_STICKER_SLUGS = [
  "different-by-default",
  "off-the-map",
  "main-character-energy",
  "the-random-archive",
] as const;

export function isGstoreStickerSlug(slug: string): boolean {
  return (GSTORE_STICKER_SLUGS as readonly string[]).includes(slug);
}

export function getStickerCreditPrice(slug: string): number | null {
  if (!isGstoreStickerSlug(slug)) return null;
  return GSTORE_STICKER_CREDITS;
}

/** One purchasable SKU per BASICS colour (must precede signature tee slug set). */
export const GSTORE_BASICS_COLOR_VARIANT_SLUGS = [
  "vanta-midnight",
  "vanta-sage",
  "monogram-starlight",
  "monogram-espresso",
  "earthform-obsidian",
  "earthform-umber",
  "flux-crimson",
  "flux-obsidian",
  "vertical-bordeaux",
  "vertical-pacific-teal",
] as const;

/** Live storefront signature tees that support INR + credits checkout. */
export const GSTORE_SIGNATURE_TEE_SLUGS: ReadonlySet<string> = new Set([
  "cherry-blossom-tshirt",
  "golden-arc-tshirt",
  "orbit-tshirt",
  "ignite",
  "eden",
  "pace",
  "eclipse",
  "vanta",
  "monogram",
  "earthform",
  "flux",
  "vertical",
  ...GSTORE_BASICS_COLOR_VARIANT_SLUGS,
]);

/**
 * Server-authoritative GVRZE credits price for hybrid Gstore products.
 * Returns null when credits checkout is not configured for the slug.
 */
export function resolveGstoreCreditPrice(slug: string): number | null {
  const row = getProductPrice(slug);
  if (!row) return null;
  if (row.creditPrice != null && row.creditPrice > 0) return row.creditPrice;
  if (row.category === "tshirts" && GSTORE_SIGNATURE_TEE_SLUGS.has(slug)) {
    return gstoreTeeCreditsForCollection(storefrontTeeCollectionFromSlug(slug));
  }
  return null;
}

/** Whether the slug can complete authenticated credits checkout on the server. */
export function isGstoreCreditsCheckoutSlug(slug: string): boolean {
  return resolveGstoreCreditPrice(slug) !== null;
}

/** @deprecated Use collection-specific constants. */
export const GSTORE_STANDARD_TEE_PRICE_MINOR = GSTORE_BASICS_TEE_PRICE_MINOR;
/** @deprecated Use collection-specific constants. */
export const GSTORE_STANDARD_TEE_CREDITS = GSTORE_BASICS_TEE_CREDITS;

/** Parent design slugs under T-Shirts → BASICS (composite + legacy orders). */
export const GSTORE_BASICS_TEE_DESIGN_SLUGS: ReadonlySet<string> = new Set([
  "vanta",
  "monogram",
  "earthform",
  "flux",
  "vertical",
]);

/** @deprecated Use GSTORE_BASICS_TEE_DESIGN_SLUGS or GSTORE_BASICS_TEE_ALL_SLUGS. */
export const GSTORE_BASICS_TEE_SLUGS = GSTORE_BASICS_TEE_DESIGN_SLUGS;

export const GSTORE_BASICS_TEE_ALL_SLUGS: ReadonlySet<string> = new Set([
  ...GSTORE_BASICS_TEE_DESIGN_SLUGS,
  ...GSTORE_BASICS_COLOR_VARIANT_SLUGS,
]);

function basicsParentSlugFromVariant(slug: string): string | undefined {
  for (const parent of GSTORE_BASICS_TEE_DESIGN_SLUGS) {
    if (slug.startsWith(`${parent}-`) && slug.length > parent.length + 1) {
      return parent;
    }
  }
  return undefined;
}

export function storefrontTeeCollectionFromSlug(slug: string): "prime" | "basics" {
  if (GSTORE_BASICS_TEE_ALL_SLUGS.has(slug)) return "basics";
  if (basicsParentSlugFromVariant(slug)) return "basics";
  return "prime";
}

export function gstoreTeePriceMinorForCollection(line: "prime" | "basics"): number {
  return line === "basics" ? GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR : GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR;
}

const MONOGRAM_EARTHFORM_BASICS_PARENTS = new Set(["monogram", "earthform"]);

export function isGstoreBasicsMonogramOrEarthformSlug(slug: string): boolean {
  if (slug === "monogram" || slug === "earthform") return true;
  const parent = basicsParentSlugFromVariant(slug);
  return parent !== undefined && MONOGRAM_EARTHFORM_BASICS_PARENTS.has(parent);
}

export function isGstorePrimeBloomSlug(slug: string): boolean {
  return slug === "cherry-blossom-tshirt";
}

/** GST-inclusive list MRP for a storefront signature tee slug. */
export function gstoreTeeMrpMinorForSlug(slug: string): number {
  if (GSTORE_BASICS_TEE_ALL_SLUGS.has(slug) || basicsParentSlugFromVariant(slug)) {
    return isGstoreBasicsMonogramOrEarthformSlug(slug)
      ? GSTORE_BASICS_MONOGRAM_EARTHFORM_PRICE_MINOR
      : GSTORE_BASICS_TEE_PRICE_MINOR;
  }
  if (isGstorePrimeBloomSlug(slug)) {
    return GSTORE_PRIME_BLOOM_PRICE_MINOR;
  }
  return GSTORE_PRIME_TEE_PRICE_MINOR;
}

/** Checkout-authoritative launch selling price for a live storefront signature tee slug. */
export function gstoreTeeSellingPriceMinorForSlug(slug: string): number {
  if (GSTORE_BASICS_TEE_ALL_SLUGS.has(slug) || basicsParentSlugFromVariant(slug)) {
    return isGstoreBasicsMonogramOrEarthformSlug(slug)
      ? GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR
      : GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR;
  }
  if (isGstorePrimeBloomSlug(slug)) {
    return GSTORE_PRIME_BLOOM_PRICE_MINOR;
  }
  return GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR;
}

/** @deprecated Alias for {@link gstoreTeeSellingPriceMinorForSlug}. */
export function gstoreTeePriceMinorForSlug(slug: string): number {
  return gstoreTeeSellingPriceMinorForSlug(slug);
}

/** Strikethrough list MRP when a launch offer applies; otherwise null (e.g. Bloom). */
export function gstoreTeeLaunchSavingsMinorForSlug(slug: string): number {
  const compareAt = gstoreTeeCompareAtMinorForSlug(slug);
  if (compareAt === null) return 0;
  return Math.max(0, compareAt - gstoreTeeSellingPriceMinorForSlug(slug));
}

/** Aggregate launch savings for cart/checkout line items (per-unit × qty). */
export function gstoreLaunchOfferSavingsTotalMinor(
  lines: ReadonlyArray<{ slug: string; quantity: number }>,
): number {
  return lines.reduce(
    (sum, line) => sum + gstoreTeeLaunchSavingsMinorForSlug(line.slug) * line.quantity,
    0,
  );
}

export type SignatureTeePricingAuditRow = {
  slug: string;
  name: string;
  collection: "basics" | "prime";
  mrpMinor: number;
  sellingMinor: number;
  savingsMinor: number;
};

/** Read-only price book for admin dashboards and audits. */
export function signatureTeePricingAuditRows(): SignatureTeePricingAuditRow[] {
  const slugs = [...GSTORE_SIGNATURE_TEE_SLUGS].sort();
  return slugs.map((slug) => {
    const row = getProductPrice(slug);
    const sellingMinor = gstoreTeeSellingPriceMinorForSlug(slug);
    const mrpMinor = gstoreTeeMrpMinorForSlug(slug);
    return {
      slug,
      name: row?.name ?? slug,
      collection: storefrontTeeCollectionFromSlug(slug),
      mrpMinor,
      sellingMinor,
      savingsMinor: Math.max(0, mrpMinor - sellingMinor),
    };
  });
}

export function gstoreTeeCompareAtMinorForSlug(slug: string): number | null {
  if (
    !GSTORE_SIGNATURE_TEE_SLUGS.has(slug) &&
    slug !== "new-age-tshirt" &&
    slug !== "midnight-black-tshirt"
  ) {
    return null;
  }
  const selling = gstoreTeeSellingPriceMinorForSlug(slug);
  const mrp = gstoreTeeMrpMinorForSlug(slug);
  return mrp > selling ? mrp : null;
}

export function gstoreTeeCreditsForCollection(line: "prime" | "basics"): number {
  return line === "basics" ? GSTORE_BASICS_TEE_CREDITS : GSTORE_PRIME_TEE_CREDITS;
}

function formatStorefrontTeeRupeesLabel(priceMinor: number): string {
  const rupees = priceMinor / 100;
  return `Rs. ${rupees.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function storefrontTeePriceLabelForSlug(slug: string): string {
  const minor = gstoreTeeSellingPriceMinorForSlug(slug);
  const credits = gstoreTeeCreditsForCollection(storefrontTeeCollectionFromSlug(slug));
  return `${formatStorefrontTeeRupeesLabel(minor)} or ${credits} credits`;
}

export function storefrontTeePriceLabelForCollection(line: "prime" | "basics"): string {
  const minor =
    line === "basics" ? GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR : GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR;
  const credits = gstoreTeeCreditsForCollection(line);
  return `${formatStorefrontTeeRupeesLabel(minor)} or ${credits} credits`;
}

export type GstoreProductPrice = {
  slug: string;
  name: string;
  /** Price in INR paise (₹1 = 100 paise). */
  priceMinor: number;
  /** Whole GVRZE credits when hybrid sticker pricing applies. */
  creditPrice?: number;
  /** Whether the product requires shipping (physical). */
  physical: boolean;
  /** Category for shipping calculation. */
  category: string;
};

/**
 * Map of slug → product price data.
 * Used server-side to validate cart items before creating an order.
 */
export const GSTORE_PRODUCT_PRICES: Record<string, GstoreProductPrice> = {
  // ── Storefront Signature Tees ─────────────────────────────────────────
  // Retired from the live storefront. Kept so historical orders still resolve.
  "midnight-black-tshirt": {
    slug: "midnight-black-tshirt",
    name: "Midnight Black T-Shirt",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "cherry-blossom-tshirt": {
    slug: "cherry-blossom-tshirt",
    name: "BLOOM",
    priceMinor: GSTORE_PRIME_BLOOM_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "golden-arc-tshirt": {
    slug: "golden-arc-tshirt",
    name: "TERRA",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "orbit-tshirt": {
    slug: "orbit-tshirt",
    name: "ORBIT",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  // Alias: New Age was renamed to ORBIT. Keep the old slug so historical
  // carts and order lookups still resolve to the same GST-inclusive price.
  "new-age-tshirt": {
    slug: "new-age-tshirt",
    name: "ORBIT",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  ignite: {
    slug: "ignite",
    name: "IGNITE",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  eden: {
    slug: "eden",
    name: "EDEN",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  pace: {
    slug: "pace",
    name: "PACE",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  eclipse: {
    slug: "eclipse",
    name: "ECLIPSE",
    priceMinor: GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  vanta: {
    slug: "vanta",
    name: "VANTA",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  monogram: {
    slug: "monogram",
    name: "MONOGRAM",
    priceMinor: GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  earthform: {
    slug: "earthform",
    name: "EARTHFORM",
    priceMinor: GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  flux: {
    slug: "flux",
    name: "FLUX",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  vertical: {
    slug: "vertical",
    name: "VERTICAL",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "vanta-midnight": {
    slug: "vanta-midnight",
    name: "VANTA — Midnight",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "vanta-sage": {
    slug: "vanta-sage",
    name: "VANTA — Sage",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "monogram-starlight": {
    slug: "monogram-starlight",
    name: "MONOGRAM — Starlight",
    priceMinor: GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "monogram-espresso": {
    slug: "monogram-espresso",
    name: "MONOGRAM — Espresso",
    priceMinor: GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "earthform-obsidian": {
    slug: "earthform-obsidian",
    name: "EARTHFORM — Obsidian",
    priceMinor: GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "earthform-umber": {
    slug: "earthform-umber",
    name: "EARTHFORM — Umber",
    priceMinor: GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "flux-crimson": {
    slug: "flux-crimson",
    name: "FLUX — Crimson",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "flux-obsidian": {
    slug: "flux-obsidian",
    name: "FLUX — Obsidian",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "vertical-bordeaux": {
    slug: "vertical-bordeaux",
    name: "VERTICAL — Bordeaux",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },
  "vertical-pacific-teal": {
    slug: "vertical-pacific-teal",
    name: "VERTICAL — Pacific Teal",
    priceMinor: GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
    physical: true,
    category: "tshirts",
  },

  // ── Catalogue T-Shirts ────────────────────────────────────────────────
  "tshirt-know-the-capital": {
    slug: "tshirt-know-the-capital",
    name: "I KNOW THE CAPITAL. YOU KNOW THE VIBES.",
    priceMinor: 370_000,   // ₹3,700
    physical: true,
    category: "tshirts",
  },
  "meridian-tee": {
    slug: "meridian-tee",
    name: "Meridian Tee",
    priceMinor: 340_000,   // ₹3,400
    physical: true,
    category: "tshirts",
  },
  "continents-tee": {
    slug: "continents-tee",
    name: "Seven Continents Tee",
    priceMinor: 340_000,   // ₹3,400
    physical: true,
    category: "tshirts",
  },
  "latitude-longitude-tee": {
    slug: "latitude-longitude-tee",
    name: "Lat/Long Coordinates Tee",
    priceMinor: 320_000,   // ₹3,200
    physical: true,
    category: "tshirts",
  },
  "country-silhouette-tee": {
    slug: "country-silhouette-tee",
    name: "Country Silhouette Tee",
    priceMinor: 320_000,   // ₹3,200
    physical: true,
    category: "tshirts",
  },

  // ── Hoodies ───────────────────────────────────────────────────────────
  "hoodie-every-point-has-a-story": {
    slug: "hoodie-every-point-has-a-story",
    name: "Every Point Has a Story Hoodie",
    priceMinor: 549_900,   // ₹5,499
    physical: true,
    category: "hoodies",
  },
  "atlas-hoodie": {
    slug: "atlas-hoodie",
    name: "Atlas Hoodie",
    priceMinor: 499_900,   // ₹4,999
    physical: true,
    category: "hoodies",
  },
  "expedition-hoodie": {
    slug: "expedition-hoodie",
    name: "Expedition Hoodie",
    priceMinor: 549_900,   // ₹5,499
    physical: true,
    category: "hoodies",
  },
  "born-to-roam-hoodie": {
    slug: "born-to-roam-hoodie",
    name: "Born to Roam Hoodie",
    priceMinor: 499_900,   // ₹4,999
    physical: true,
    category: "hoodies",
  },

  // ── Accessories ───────────────────────────────────────────────────────
  "flag-sticker-pack": {
    slug: "flag-sticker-pack",
    name: "Flag Sticker Pack",
    priceMinor: 120_000,   // ₹1,200
    physical: true,
    category: "accessories",
  },
  "continent-sticker-set": {
    slug: "continent-sticker-set",
    name: "Continent Sticker Set",
    priceMinor: 99_900,    // ₹999
    physical: true,
    category: "accessories",
  },
  "different-by-default": {
    slug: "different-by-default",
    name: "DIFFERENT BY DEFAULT",
    priceMinor: GSTORE_STICKER_PRICE_MINOR,
    creditPrice: GSTORE_STICKER_CREDITS,
    physical: true,
    category: "accessories",
  },
  "off-the-map": {
    slug: "off-the-map",
    name: "OFF THE MAP",
    priceMinor: GSTORE_STICKER_PRICE_MINOR,
    creditPrice: GSTORE_STICKER_CREDITS,
    physical: true,
    category: "accessories",
  },
  "main-character-energy": {
    slug: "main-character-energy",
    name: "MAIN CHARACTER ENERGY",
    priceMinor: GSTORE_STICKER_PRICE_MINOR,
    creditPrice: GSTORE_STICKER_CREDITS,
    physical: true,
    category: "accessories",
  },
  "the-random-archive": {
    slug: "the-random-archive",
    name: "THE RANDOM ARCHIVE",
    priceMinor: GSTORE_STICKER_PRICE_MINOR,
    creditPrice: GSTORE_STICKER_CREDITS,
    physical: true,
    category: "accessories",
  },
  "old-world-mug": {
    slug: "old-world-mug",
    name: "Old World Mug",
    priceMinor: 220_000,   // ₹2,200
    physical: true,
    category: "accessories",
  },
  "expedition-enamel-mug": {
    slug: "expedition-enamel-mug",
    name: "Expedition Enamel Mug",
    priceMinor: 199_900,   // ₹1,999
    physical: true,
    category: "accessories",
  },
  "desk-globe-mini": {
    slug: "desk-globe-mini",
    name: "Mini Desk Globe",
    priceMinor: 349_900,   // ₹3,499
    physical: true,
    category: "accessories",
  },
  "bronze-world-map-poster": {
    slug: "bronze-world-map-poster",
    name: "Bronze World Map Poster",
    priceMinor: 450_000,   // ₹4,500
    physical: true,
    category: "accessories",
  },
};

/**
 * Returns the server-authoritative price for a product slug.
 * Returns null if the product is not found (treat as unavailable).
 */
export function getProductPrice(slug: string): GstoreProductPrice | null {
  return GSTORE_PRODUCT_PRICES[slug] ?? null;
}

/** Checkout-authoritative MRP in INR paise, or null when the slug is not in the sale catalog. */
export function authoritativePriceMinor(slug: string): number | null {
  return getProductPrice(slug)?.priceMinor ?? null;
}

/**
 * Resolve a display/checkout minor amount: authoritative catalog first; otherwise explicit
 * whole-rupee legacy metadata (merch cards not yet mapped in `GSTORE_PRODUCT_PRICES`).
 */
export function resolveGstorePriceMinor(
  slug: string,
  legacyWholeRupees?: number | null,
): number | null {
  const catalog = authoritativePriceMinor(slug);
  if (catalog !== null) return catalog;
  if (legacyWholeRupees == null) return null;
  return legacyWholeRupees * 100;
}

/**
 * Static PRODUCTS overlay: catalog price, else explicit paise (&gt;= 100_000) — no unit guessing.
 */
export function staticPresentationPriceMinor(
  slug: string,
  staticPricePaise: number | null | undefined,
): number | null {
  const catalog = authoritativePriceMinor(slug);
  if (catalog !== null) return catalog;
  if (staticPricePaise == null) return null;
  return staticPricePaise >= 100_000 ? staticPricePaise : null;
}

/** @deprecated Use staticPresentationPriceMinor */
export const normalizeCatalogPriceMinor = staticPresentationPriceMinor;

/** Live catalogue name for renamed products without rewriting stored orders. */
export function displayGstoreProductName(slug: string, storedName?: string): string {
  return getProductPrice(slug)?.name ?? storedName ?? slug;
}

/** Gstore physical delivery options (India). */
export type GstoreShippingMethod = "standard" | "express";

export const GSTORE_EXPRESS_SHIPPING_MINOR = 15_000; // ₹150

/**
 * Flat standard shipping (once per order) when live sticker collections are in the cart.
 * Must match `gstore_sticker_standard_shipping_minor()` in Postgres.
 */
export const GSTORE_STICKER_STANDARD_SHIPPING_MINOR = 4_900; // ₹49

export const GSTORE_SHIPPING_COSTS: Record<GstoreShippingMethod, number> = {
  standard: 0,
  express: GSTORE_EXPRESS_SHIPPING_MINOR,
};

export type GstoreShippingBreakdown = {
  stickerShippingMinor: number;
  deliverySurchargeMinor: number;
  totalMinor: number;
};

export function cartHasGstoreStickerSlugs(slugs: readonly string[]): boolean {
  return slugs.some((slug) => isGstoreStickerSlug(slug));
}

/** @deprecated Free standard delivery — no minimum order threshold. */
export const FREE_SHIPPING_THRESHOLD_MINOR = 0;

/**
 * Dormant GST rate for Gstore physical products (18%).
 * Kept so GST can be re-enabled via GST_ENABLED=true without rebuilding
 * pricing. While GST is disabled, computeTaxMinor returns 0 and payable
 * totals are subtotal + shipping − discount.
 */
export const GSTORE_GST_RATE = 0.18;

export function isGstoreShippingMethod(method: string): method is GstoreShippingMethod {
  return method === "standard" || method === "express";
}

export function gstoreDeliveryEstimateLabel(method: GstoreShippingMethod): string {
  return method === "express"
    ? "Priority delivery within 3–4 days"
    : "Estimated delivery: 5–7 days";
}

/**
 * INR shipping breakdown for physical Gstore orders.
 * Sticker flat shipping applies once per cart (not per sticker line). Express surcharge is order-wide.
 */
export function computeShippingBreakdown(
  method: string,
  hasPhysical: boolean,
  hasStickers: boolean,
): GstoreShippingBreakdown {
  if (!hasPhysical) {
    return { stickerShippingMinor: 0, deliverySurchargeMinor: 0, totalMinor: 0 };
  }

  const stickerShippingMinor = hasStickers ? GSTORE_STICKER_STANDARD_SHIPPING_MINOR : 0;
  const deliverySurchargeMinor =
    isGstoreShippingMethod(method) && method === "express" ? GSTORE_EXPRESS_SHIPPING_MINOR : 0;

  return {
    stickerShippingMinor,
    deliverySurchargeMinor,
    totalMinor: stickerShippingMinor + deliverySurchargeMinor,
  };
}

/**
 * Compute the INR shipping surcharge for physical Gstore orders.
 * Subtotal is ignored (kept for call-site compatibility). Digital-only carts: ₹0.
 */
export function computeShippingMinor(
  method: string,
  _subtotalMinor: number,
  hasPhysical: boolean,
  hasStickers = false,
): number {
  return computeShippingBreakdown(method, hasPhysical, hasStickers).totalMinor;
}

/**
 * Dormant inclusive-GST extract. Used only when GST_ENABLED=true.
 * Formula: Inclusive_Price × Rate / (1 + Rate). Never added on top of prices.
 */
export function extractInclusiveGstMinor(subtotalMinor: number): number {
  return Math.round((subtotalMinor * GSTORE_GST_RATE) / (1 + GSTORE_GST_RATE));
}

/**
 * Tax stored on new Gstore orders.
 * While GST_ENABLED is false this is always 0 — shipping is not taxed.
 */
export function computeTaxMinor(subtotalMinor: number, _shippingMinor: number): number {
  if (!gstEnabled()) return 0;
  return extractInclusiveGstMinor(subtotalMinor);
}

/**
 * Payable amount sent to checkout, Razorpay, webhooks, admin, and invoices.
 * Total = product subtotal + shipping − discount. Tax is never added.
 */
export function computeOrderTotalMinor(
  subtotalMinor: number,
  shippingMinor: number,
  discountMinor = 0,
): number {
  return subtotalMinor + shippingMinor - discountMinor;
}

/** Checkout / payment initiation amounts for a Gstore order. */
export function gstorePayableTotals(
  subtotalMinor: number,
  shippingMinor: number,
  discountMinor = 0,
): { taxMinor: number; totalMinor: number } {
  return {
    taxMinor: computeTaxMinor(subtotalMinor, shippingMinor),
    totalMinor: computeOrderTotalMinor(subtotalMinor, shippingMinor, discountMinor),
  };
}

/** Format paise as a rupee string: ₹2,699 */
export function formatInrPaise(paise: number): string {
  const rupees = paise / 100;
  return rupees.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}
