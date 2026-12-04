/**
 * Expands BASICS multi-colour signature tees into one storefront product per colour.
 * Legacy parent slugs (e.g. `vanta`) stay in the index for carts and order history only.
 */
import { storefrontTeePriceLabelForSlug } from "../lib/gstoreProductPrices.ts";

import type { StorefrontTeeColorVariant, StorefrontTeeProduct } from "./storefront-product-data.ts";

export const BASICS_MULTI_COLOR_PARENT_SLUGS = [
  "vanta",
  "monogram",
  "earthform",
  "flux",
  "vertical",
] as const;

export type BasicsMultiColorParentSlug = (typeof BASICS_MULTI_COLOR_PARENT_SLUGS)[number];

const BASICS_PARENT_SET = new Set<string>(BASICS_MULTI_COLOR_PARENT_SLUGS);

export function isBasicsMultiColorParentSlug(slug: string): slug is BasicsMultiColorParentSlug {
  return BASICS_PARENT_SET.has(slug);
}

/** Slug for a single colour variant: `{design}-{colorId}` */
export function basicsColorVariantSlug(designSlug: string, colorId: string): string {
  return `${designSlug}-${colorId}`;
}

/** Parent design slug from a variant slug, if it matches the BASICS pattern. */
export function parentSlugFromColorVariant(slug: string): string | undefined {
  for (const parent of BASICS_MULTI_COLOR_PARENT_SLUGS) {
    if (slug.startsWith(`${parent}-`) && slug.length > parent.length + 1) {
      return parent;
    }
  }
  return undefined;
}

function isBasicsMultiColorTee(tee: StorefrontTeeProduct): boolean {
  return (
    tee.collectionLine === "basics" &&
    tee.enableColorSelector === true &&
    (tee.colors?.length ?? 0) > 1
  );
}

function mapRelatedToColorVariants(relatedIds: string[], sourceById: Map<string, StorefrontTeeProduct>): string[] {
  return relatedIds.map((rid) => {
    const related = sourceById.get(rid);
    if (related && isBasicsMultiColorTee(related)) {
      const defaultColor = related.colors!.find((c) => c.id === related.defaultColour?.id) ?? related.colors![0];
      return basicsColorVariantSlug(related.id, defaultColor.id);
    }
    return rid;
  });
}

export function expandBasicsColorVariant(
  parent: StorefrontTeeProduct,
  color: StorefrontTeeColorVariant,
  sourceById: Map<string, StorefrontTeeProduct>,
): StorefrontTeeProduct {
  const variantId = basicsColorVariantSlug(parent.id, color.id);
  return {
    ...parent,
    id: variantId,
    name: `${parent.name} — ${color.label}`,
    priceLabel: storefrontTeePriceLabelForSlug(variantId),
    enableColorSelector: false,
    colors: undefined,
    defaultColour: { id: color.id, label: color.label, hex: color.hex },
    image: color.image,
    gallery: color.gallery,
    tone: color.hex,
    relatedIds: mapRelatedToColorVariants(parent.relatedIds, sourceById),
  };
}

/** Live catalogue: PRIME tees + one product per BASICS colour. */
export function buildCatalogStorefrontTees(source: readonly StorefrontTeeProduct[]): StorefrontTeeProduct[] {
  const sourceById = new Map(source.map((tee) => [tee.id, tee]));
  const out: StorefrontTeeProduct[] = [];

  for (const tee of source) {
    if (isBasicsMultiColorTee(tee)) {
      for (const color of tee.colors!) {
        out.push(expandBasicsColorVariant(tee, color, sourceById));
      }
    } else {
      out.push(tee);
    }
  }

  return out.map((tee) => ({
    ...tee,
    priceLabel: storefrontTeePriceLabelForSlug(tee.id),
  }));
}

/** PDP redirect: composite BASICS slug → default colour variant. */
export function basicsParentPdpRedirectSlug(parentSlug: string, parent: StorefrontTeeProduct): string | undefined {
  if (!isBasicsMultiColorParentSlug(parentSlug) || !isBasicsMultiColorTee(parent)) return undefined;
  const defaultColor =
    parent.colors!.find((c) => c.id === parent.defaultColour?.id) ?? parent.colors![0];
  return basicsColorVariantSlug(parent.id, defaultColor.id);
}