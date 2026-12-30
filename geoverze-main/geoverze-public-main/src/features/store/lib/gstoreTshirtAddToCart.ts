import type { Product } from "../data/products.ts";
import { tshirtSizesFrom } from "../storefront/sizeGuide.ts";

export const GSTORE_NAV_CART_ID = "gstore-nav-cart";
export const GSTORE_FLOATING_CART_ID = "gstore-floating-cart";

/** T-shirts with a Size option must go through the size-selection modal. */
export function productRequiresTshirtSizeSelection(
  product: Pick<Product, "category" | "options">,
): boolean {
  if (product.category !== "tshirts") return false;
  return product.options.some((option) => option.label === "Size");
}

/** Listing/PDP adds without a chosen Size must open the modal — never default to S. */
export function shouldOpenTshirtSizeModal(
  product: Pick<Product, "category" | "options">,
  options?: Record<string, string>,
): boolean {
  if (!productRequiresTshirtSizeSelection(product)) return false;
  return !options?.["Size"];
}

export function tshirtSizeOptionValues(product: Product): string[] {
  const option = product.options.find((entry) => entry.label === "Size");
  const raw = option?.values.length ? [...option.values] : [];
  return tshirtSizesFrom(raw);
}

export function isTshirtSizeAvailable(product: Product, size: string): boolean {
  if (product.stock === "sold-out" || product.comingSoon) return false;
  return tshirtSizeOptionValues(product).includes(size);
}

/** Defaults for listing add, omitting Size so the modal can collect it. */
export function optionsWithoutTshirtSize(product: Product): Record<string, string> {
  const options: Record<string, string> = {};
  for (const option of product.options) {
    if (productRequiresTshirtSizeSelection(product) && option.label === "Size") continue;
    const first = option.values[0];
    if (first) options[option.label] = first;
  }
  return options;
}

/** Drop Size from a caller-supplied option bag (colour, payment, etc. stay). */
export function optionsWithoutTshirtSizeFrom(
  options: Record<string, string> | undefined,
): Record<string, string> {
  if (!options) return {};
  const next = { ...options };
  delete next["Size"];
  return next;
}
