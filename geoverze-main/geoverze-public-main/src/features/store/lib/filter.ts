/** Catalogue filtering, sorting and search for the Gstore browse surfaces. */
import type { Product } from "../data/products";
import { isProductListed } from "../data/products";
import {
  browseMerchandisePriorityTier as merchandiseTier,
  PRICE_BANDS,
  type AvailabilityId,
  type CreditFilterId,
  type PriceBandId,
  type StoreSortId,
} from "../data/taxonomy";

export type ProductFilters = {
  group: string;
  category: string;
  price: string;
  credits: string;
  availability: string;
  query: string;
  /** Credits the shopper currently holds — used by the `affordable` filter. */
  balance: number | null;
};

function matchesPrice(product: Product, band: PriceBandId): boolean {
  const definition = PRICE_BANDS.find((b) => b.id === band);
  if (!definition) return true;
  if (product.price === null) return false;
  return product.price >= definition.min && product.price < definition.max;
}

function matchesCredits(product: Product, filter: CreditFilterId, balance: number | null): boolean {
  if (filter === "credits-accepted") return product.credits !== null;
  if (filter === "credits-only") return product.credits !== null && product.price === null;
  if (balance === null) return false;
  return product.credits !== null && product.credits <= balance;
}

export function filterProducts(
  products: readonly Product[],
  filters: ProductFilters,
): readonly Product[] {
  const query = filters.query.trim().toLowerCase();

  return products.filter((product) => {
    if (!isProductListed(product)) return false;
    if (filters.group !== "all" && product.group !== filters.group) return false;
    if (filters.category !== "all" && product.category !== filters.category) return false;
    if (filters.price !== "all" && !matchesPrice(product, filters.price as PriceBandId))
      return false;
    if (
      filters.credits !== "all" &&
      !matchesCredits(product, filters.credits as CreditFilterId, filters.balance)
    ) {
      return false;
    }
    if (
      filters.availability !== "all" &&
      product.stock !== (filters.availability as AvailabilityId)
    ) {
      return false;
    }
    if (query) {
      const haystack = [product.name, product.tagline, product.description, ...product.tags]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function sortProducts(products: readonly Product[], sort: StoreSortId): Product[] {
  const list = [...products];
  const price = (p: Product) => p.price ?? Number.POSITIVE_INFINITY;
  const credits = (p: Product) => p.credits ?? Number.POSITIVE_INFINITY;

  switch (sort) {
    case "newest":
      return list.sort((a, b) => b.releasedAt.localeCompare(a.releasedAt));
    case "price-asc":
      return list.sort((a, b) => price(a) - price(b));
    case "price-desc":
      return list.sort((a, b) => price(b) - price(a));
    case "rating":
      return list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    case "credits-asc":
      return list.sort((a, b) => credits(a) - credits(b));
    case "popular":
    default:
      return list.sort((a, b) => b.popularity - a.popularity);
  }
}

export function browseMerchandisePriorityTier(product: Product) {
  return merchandiseTier(product.category, product.group);
}

/**
 * Collections / All Products sort: tiered merchandise priority, then existing sort within each tier.
 * Apply after filters so pagination sees T-shirts before stickers.
 */
export function sortBrowseAllProducts(
  products: readonly Product[],
  sort: StoreSortId = "popular",
): Product[] {
  const withinTier = sortProducts(products, sort);
  const ranked = withinTier.map((product, index) => ({ product, index }));
  ranked.sort((a, b) => {
    const tierDelta =
      browseMerchandisePriorityTier(a.product) - browseMerchandisePriorityTier(b.product);
    if (tierDelta !== 0) return tierDelta;
    return a.index - b.index;
  });
  return ranked.map((entry) => entry.product);
}

export function bestSellers(products: readonly Product[], limit?: number): readonly Product[] {
  const ranked = products.filter((p) => p.bestSeller && isProductListed(p));
  return limit === undefined ? ranked : ranked.slice(0, limit);
}

/** Credit-claimable items ordered by cheapest first. */
export function creditPicks(
  products: readonly Product[],
  balance: number | null,
  limit = 4,
): readonly Product[] {
  if (balance === null) return [];
  return products
    .filter((p) => p.credits !== null && p.credits <= balance)
    .sort((a, b) => (a.credits ?? 0) - (b.credits ?? 0))
    .slice(0, limit);
}

export type ProductSearchHit = Product & { score: number };

/** Ranked Gstore product search over name, slug, tags, category and copy. */
export function searchStoreProducts(
  products: readonly Product[],
  query: string,
  limit = 12,
): ProductSearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return [];

  const hits: ProductSearchHit[] = [];
  for (const product of products) {
    if (!isProductListed(product)) continue;

    const name = product.name.toLowerCase();
    const slug = product.slug.toLowerCase();
    const id = product.id.toLowerCase();
    const category = product.category.toLowerCase();
    const tagline = product.tagline.toLowerCase();
    const tags = product.tags.map((tag) => tag.toLowerCase());

    let score = 0;
    if (name === q || slug === q || id === q) score = 120;
    else if (name.startsWith(q) || slug.startsWith(q)) score = 100;
    else if (name.includes(q)) score = 80;
    else if (slug.includes(q) || id.includes(q)) score = 70;
    else if (tags.some((tag) => tag === q || tag.includes(q) || q.includes(tag))) score = 55;
    else if (category.includes(q) || q.includes(category)) score = 45;
    else if (tagline.includes(q) || product.description.toLowerCase().includes(q)) score = 30;

    if (score > 0) hits.push({ ...product, score });
  }

  return hits.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, limit);
}
