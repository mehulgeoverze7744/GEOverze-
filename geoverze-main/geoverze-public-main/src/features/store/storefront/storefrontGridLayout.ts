/** Column breakpoints — keep in sync with `storefront.css` `.gvrze-category-grid`. */
export const STOREFRONT_GRID_COLUMNS = {
  mobile: 2,
  tablet: 3,
  desktop: 4,
} as const;

export const STOREFRONT_GRID_ROWS_PER_PAGE = 2;

export type StorefrontGridColumnCount =
  (typeof STOREFRONT_GRID_COLUMNS)[keyof typeof STOREFRONT_GRID_COLUMNS];

export function storefrontGridColumnCountForWidth(width: number): StorefrontGridColumnCount {
  if (width >= 1280) return STOREFRONT_GRID_COLUMNS.desktop;
  if (width >= 768) return STOREFRONT_GRID_COLUMNS.tablet;
  return STOREFRONT_GRID_COLUMNS.mobile;
}

export function storefrontProductsPerPage(columns: StorefrontGridColumnCount): number {
  return columns * STOREFRONT_GRID_ROWS_PER_PAGE;
}

/** 1-based grid column for the first card on an incomplete last row (centered). */
export function gridLastRowStartColumn(
  columns: number,
  itemCount: number,
): number | null {
  const remainder = itemCount % columns;
  if (remainder === 0 || itemCount === 0) return null;
  return Math.floor((columns - remainder) / 2) + 1;
}