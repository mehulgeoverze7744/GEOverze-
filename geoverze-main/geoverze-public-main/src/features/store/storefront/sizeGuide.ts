/**
 * GVRZE apparel size mapping and T-shirt garment measurements.
 */

export const APPAREL_SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"] as const;
/** Size chips on T-shirt and hoodie product pages (excludes XS). */
export const APPAREL_SELECTABLE_SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export const TSHIRT_SELECTABLE_SIZES = APPAREL_SELECTABLE_SIZES;

export type ApparelSizeId = (typeof APPAREL_SIZE_ORDER)[number];
export type TshirtSelectableSize = (typeof TSHIRT_SELECTABLE_SIZES)[number];

export type TshirtMeasurementSize = "S" | "M" | "L" | "XL" | "XXL";

export type TshirtMeasurementRow = {
  size: TshirtMeasurementSize;
  chestInches: number;
  lengthInches: number;
};

/** BASIC Series garment measurements (inches). */
export const BASIC_SERIES_SIZE_GUIDE: readonly TshirtMeasurementRow[] = [
  { size: "S", chestInches: 42, lengthInches: 27 },
  { size: "M", chestInches: 44, lengthInches: 28 },
  { size: "L", chestInches: 46, lengthInches: 29 },
  { size: "XL", chestInches: 48, lengthInches: 30 },
  { size: "XXL", chestInches: 50, lengthInches: 31 },
] as const;

/** PRIME Series garment measurements (inches). */
export const PRIME_SERIES_SIZE_GUIDE: readonly TshirtMeasurementRow[] = [
  { size: "S", chestInches: 42, lengthInches: 27 },
  { size: "M", chestInches: 44, lengthInches: 28 },
  { size: "L", chestInches: 46, lengthInches: 29 },
  { size: "XL", chestInches: 48, lengthInches: 30 },
  { size: "XXL", chestInches: 50, lengthInches: 31 },
] as const;

export type TshirtCollectionLine = "prime" | "basics";

export function tshirtSizeGuideForCollection(
  line: TshirtCollectionLine | undefined,
): readonly TshirtMeasurementRow[] {
  return line === "basics" ? BASIC_SERIES_SIZE_GUIDE : PRIME_SERIES_SIZE_GUIDE;
}

/** @deprecated Legacy non-T-shirt apparel rows — hoodies use a separate modal. */
export type SizeGuideRow = {
  size: ApparelSizeId;
  fit: string;
  note: string;
};

export const APPAREL_SIZE_GUIDE: readonly SizeGuideRow[] = [
  { size: "XS", fit: "Extra small", note: "Closest, shortest unisex fit." },
  { size: "S", fit: "Small", note: "Standard small — usual starting size." },
  { size: "M", fit: "Medium", note: "Regular unisex mid size." },
  { size: "L", fit: "Large", note: "Roomier chest and length." },
  { size: "XL", fit: "Extra large", note: "Relaxed oversized starting point." },
  { size: "XXL", fit: "2X large", note: "Most generous chest and length." },
];

export type SizeGuideKind = "tshirts" | "hoodies" | "sweatshirts" | "apparel";

export function sizeGuideKindForCategory(categorySlug: string): SizeGuideKind {
  if (categorySlug === "hoodies") return "hoodies";
  if (categorySlug === "sweatshirts") return "sweatshirts";
  if (categorySlug === "tshirts") return "tshirts";
  return "apparel";
}

export function sizeGuideTitle(kind: SizeGuideKind): string {
  if (kind === "tshirts") return "T-shirt Size Guide";
  if (kind === "hoodies") return "Hoodie size guide";
  if (kind === "sweatshirts") return "Sweatshirt size guide";
  return "Apparel size guide";
}

export const TSHIRT_SIZE_GUIDE_SUBTITLE =
  "Actual garment measurements. All measurements are in inches." as const;

export function formatInches(value: number): string {
  return `${value}"`;
}

export function rowsForSizes(available: readonly string[]): SizeGuideRow[] {
  const wanted = new Set(available.map((s) => s.toUpperCase()));
  const filtered = APPAREL_SIZE_GUIDE.filter((row) => wanted.has(row.size));
  return filtered.length > 0 ? [...filtered] : [...APPAREL_SIZE_GUIDE];
}

export function isSelectableApparelSize(size: string): boolean {
  return (APPAREL_SELECTABLE_SIZES as readonly string[]).includes(size);
}

export function isSelectableTshirtSize(size: string): boolean {
  return isSelectableApparelSize(size);
}

/** PDP size row — S–XXL; drops XS. Historical XS-only orders stay valid in records. */
export function apparelSizesFrom(available: readonly string[]): string[] {
  const filtered = available.filter(isSelectableApparelSize);
  return filtered.length > 0 ? filtered : [...APPAREL_SELECTABLE_SIZES];
}

export function tshirtSizesFrom(available: readonly string[]): string[] {
  return apparelSizesFrom(available);
}

/** Reject XS on T-shirt checkout; hoodies and tees accept S–XXL. */
export function checkoutSizeForProduct(
  category: string | undefined,
  size: string | undefined,
): string | undefined {
  if (!size) return undefined;
  if (category === "tshirts" && !isSelectableTshirtSize(size)) return undefined;
  if (
    (category === "hoodies" || category === "sweatshirts") &&
    !isSelectableApparelSize(size)
  ) {
    return undefined;
  }
  return size;
}