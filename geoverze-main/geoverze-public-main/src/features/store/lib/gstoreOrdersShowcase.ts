/**
 * Catalogue sequence for the My Orders infinite product showcase.
 * Uses the live storefront tee catalogue and existing visibility flags.
 */
import { isStorefrontDiscoverableSlug } from "../data/catalogAvailability.ts";
import { STOREFRONT_TEES } from "../storefront/storefront-product-data.ts";

export type GstoreOrdersShowcaseItem = {
  slug: string;
  name: string;
  src: string;
  alt: string;
};

export function gstoreOrdersShowcaseProducts(): GstoreOrdersShowcaseItem[] {
  return STOREFRONT_TEES.filter(
    (tee) => isStorefrontDiscoverableSlug(tee.id) && Boolean(tee.image.src),
  )
    .map((tee) => ({
      slug: tee.id,
      name: tee.name,
      src: tee.image.src,
      alt: tee.image.alt || tee.name,
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/**
 * Repeat the sequence so each loop half is long enough to fill the viewport
 * with no blank gap. The marquee then renders this sequence twice.
 */
export function repeatShowcaseSequence<T>(items: readonly T[], minLength = 8): T[] {
  if (items.length === 0) return [];
  const copies = Math.max(1, Math.ceil(minLength / items.length));
  const out: T[] = [];
  for (let i = 0; i < copies; i += 1) out.push(...items);
  return out;
}
