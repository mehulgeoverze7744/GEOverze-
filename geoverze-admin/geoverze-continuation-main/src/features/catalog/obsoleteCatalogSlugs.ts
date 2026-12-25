/**
 * Legacy Gstore SKUs removed from the active catalogue (mirrors geoverze-public-main).
 * Rows may remain in Postgres for historical orders and entitlements.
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

export const OBSOLETE_PROFILE_FRAME_SLUGS = [
  "frame-bronze-meridian",
  "frame-obsidian-edge",
] as const;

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