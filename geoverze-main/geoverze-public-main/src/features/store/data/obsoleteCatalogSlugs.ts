/**
 * Legacy Gstore SKUs removed from every active collection.
 * Records stay in `PRODUCTS` / Postgres for historical orders; discovery and checkout use
 * `isRetiredProductSlug` like other retired merchandise.
 */
export const OBSOLETE_LEGACY_DIGITAL_PRODUCT_SLUGS = [
  "capitals-mastery-pack",
  "flags-of-the-world-pack",
  "rivers-and-lakes-pack",
  "mountains-and-peaks-pack",
  "world-heritage-pack",
  "europe-learning-path",
  "africa-learning-path",
  "asia-learning-path",
  "japan-collection",
  "brazil-collection",
  "india-collection",
  "norway-collection",
  "climate-zones-theme",
  "borders-and-enclaves-theme",
  "time-zones-theme",
  "geoverze-atlas-pdf",
  "teacher-worksheet-bundle",
  "country-dataset-csv",
] as const;

/** Profile frames dropped from the live credits catalogue (example: Bronze Meridian). */
export const OBSOLETE_PROFILE_FRAME_SLUGS = [
  "frame-bronze-meridian",
  "frame-obsidian-edge",
] as const;

/** Price-catalog tees / hoodies replaced by the live storefront signature + sticker lines. */
export const OBSOLETE_LEGACY_PHYSICAL_SLUGS = [
  "new-age-tshirt",
  "tshirt-know-the-capital",
  "meridian-tee",
  "continents-tee",
  "latitude-longitude-tee",
  "country-silhouette-tee",
  "hoodie-every-point-has-a-story",
  "atlas-hoodie",
  "expedition-hoodie",
  "born-to-roam-hoodie",
] as const;

export const OBSOLETE_CATALOG_SLUGS = [
  ...OBSOLETE_LEGACY_DIGITAL_PRODUCT_SLUGS,
  ...OBSOLETE_PROFILE_FRAME_SLUGS,
  ...OBSOLETE_LEGACY_PHYSICAL_SLUGS,
] as const;