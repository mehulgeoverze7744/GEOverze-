import type { CartLine } from "@/stores/cartStore";

import type { Product } from "../data/products";
import { cartLineIdForProduct, defaultOptions } from "./cart";
import {
  formatWishlistItemTitle,
  formatWishlistOptionSummary,
  uniqueWishlistSlugs,
} from "./wishlist-display";
import type { WishlistItem } from "./wishlist-types";

export type { WishlistItem } from "./wishlist-types";
export { formatWishlistItemTitle, formatWishlistOptionSummary, uniqueWishlistSlugs };

export function wishlistItemFromCartLine(line: CartLine): WishlistItem {
  return {
    id: line.id,
    slug: line.slug,
    options: { ...line.options },
    quantity: line.quantity,
  };
}

export function wishlistItemFromProduct(
  product: Product,
  options: Record<string, string> = defaultOptions(product),
  quantity = 1,
): WishlistItem {
  return {
    id: cartLineIdForProduct(product, options),
    slug: product.slug,
    options: { ...options },
    quantity,
  };
}

export function isSlugInWishlist(items: WishlistItem[], slug: string): boolean {
  return items.some((entry) => entry.slug === slug);
}

/** Variant labels required before move-to-bag (excludes internal payment option). */
export function wishlistItemMissingOptions(
  product: Product,
  options: Record<string, string>,
): string[] {
  return product.options
    .filter((opt) => !options[opt.label]?.trim())
    .map((opt) => opt.label);
}