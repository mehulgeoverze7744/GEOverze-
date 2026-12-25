import { GSTORE_PAYMENT_OPTION_KEY } from "./gstoreDualPricing.ts";

import type { WishlistItem } from "./wishlist-types.ts";

export function formatWishlistOptionSummary(options: Record<string, string>): string {
  return Object.entries(options)
    .filter(([key]) => key !== GSTORE_PAYMENT_OPTION_KEY)
    .map(([key, value]) => `${key}: ${value}`)
    .join(" · ");
}

/** Product title with selected size, matching the Figma "Name (M)" pattern. */
export function formatWishlistItemTitle(
  name: string,
  options: Record<string, string> | undefined,
): string {
  const size = options?.Size?.trim();
  return size ? `${name} (${size})` : name;
}

export function uniqueWishlistSlugs(items: Pick<WishlistItem, "slug">[]): string[] {
  const slugs: string[] = [];
  for (const entry of items) {
    if (!slugs.includes(entry.slug)) slugs.push(entry.slug);
  }
  return slugs;
}