import { GSTORE_PAYMENT_OPTION_KEY } from "./gstoreDualPricing.ts";

import type { WishlistItem } from "./wishlist-types.ts";

export function formatWishlistOptionSummary(options: Record<string, string>): string {
  return Object.entries(options)
    .filter(([key]) => key !== GSTORE_PAYMENT_OPTION_KEY)
    .map(([key, value]) => `${key}: ${value}`)
    .join(" · ");
}

export function uniqueWishlistSlugs(items: Pick<WishlistItem, "slug">[]): string[] {
  const slugs: string[] = [];
  for (const entry of items) {
    if (!slugs.includes(entry.slug)) slugs.push(entry.slug);
  }
  return slugs;
}