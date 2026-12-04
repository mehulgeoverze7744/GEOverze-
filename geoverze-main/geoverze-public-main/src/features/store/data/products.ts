/**
 * Gstore catalogue.
 *
 * Placeholder merchandising data with the shape a real commerce backend would
 * return. Money is stored in INR paise and credits are whole GEO
 * credits, so a product can be money-only, credits-only or hybrid.
 */
import { merchProductById } from "@/features/marketing/data/geostoreMerch";

import {
  canonicalStorefrontTeeSlug,
  storefrontTeeCredits,
  storefrontTeePriceMinor,
  STOREFRONT_TEE_SOURCE,
  STOREFRONT_TEES,
  type StorefrontTeeProduct,
} from "../storefront/storefront-product-data";
import { parentSlugFromColorVariant } from "../storefront/storefront-basics-color-variants.ts";

import {
  gstoreTeeCompareAtMinorForSlug,
  staticPresentationPriceMinor,
} from "../lib/gstoreProductPrices";

import {
  GTA_VI_REWARD_CREDITS,
  GTA_VI_REWARD_SLUG,
  isBasicsCompositeParentSlug,
  isPurchaseLockedProduct,
  isRetiredProductSlug,
  isStorefrontUnlistedSlug,
  LISTING_HIDDEN_PRODUCT_SLUGS,
} from "./catalogAvailability";
import { categoryById, type StoreCategoryId, type StoreGroupId } from "./taxonomy";

export {
  ACCESSORIES_LOOKBOOK_SLUGS,
  ACCESSORIES_STICKER_SLUGS,
  isAccessoriesLookbook,
  isAccessoryLookbookCategory,
} from "./catalogAvailability";

/** Shared with merch shelves — do not duplicate listing fields. */
const everyPointHoodieMerch = merchProductById("hoodie-every-point-has-a-story");

export type StockState = "in-stock" | "low" | "preorder" | "sold-out";
export type PriceMode = "money" | "credits" | "hybrid";

export type ProductOption = {
  label: string;
  values: readonly string[];
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: StoreCategoryId;
  group: StoreGroupId;
  /** Price in INR paise. `null` for credits-only items. */
  price: number | null;
  /** Struck-through reference price in minor units, or `null`. */
  compareAt: number | null;
  /** Credit cost, or `null` when the item cannot be claimed with credits. */
  credits: number | null;
  mode: PriceMode;
  rating: number;
  reviews: number;
  popularity: number;
  stock: StockState;
  releasedAt: string;
  limited: boolean;
  featured: boolean;
  bestSeller: boolean;
  options: readonly ProductOption[];
  features: readonly string[];
  specs: readonly { label: string; value: string }[];
  tags: readonly string[];
  /** Hidden from purchase until the item is released. */
  comingSoon: boolean;
};

type Draft = Partial<Product> & {
  slug: string;
  name: string;
  tagline: string;
  category: StoreCategoryId;
};

let seq = 0;

function make(draft: Draft): Product {
  seq += 1;
  const group = categoryById(draft.category)?.group ?? "merch";
  const comingSoon = draft.comingSoon ?? false;
  const price =
    comingSoon || draft.price == null
      ? null
      : staticPresentationPriceMinor(draft.slug, draft.price);
  const credits =
    comingSoon && draft.credits == null ? null : (draft.credits ?? null);
  const mode: PriceMode =
    price !== null && credits !== null
      ? "hybrid"
      : price !== null
        ? "money"
        : credits !== null
          ? "credits"
          : "money";

  return {
    id: `p-${String(seq).padStart(3, "0")}`,
    slug: draft.slug,
    name: draft.name,
    tagline: draft.tagline,
    description:
      draft.description ??
      `${draft.name} — part of the GVRZE collection. Designed in the same bronze-on-charcoal language as the platform and made to survive daily use.`,
    category: draft.category,
    group,
    price,
    compareAt: draft.compareAt ?? null,
    credits,
    mode,
    rating: draft.rating ?? 4.6,
    reviews: draft.reviews ?? 48,
    popularity: draft.popularity ?? 50,
    stock: draft.stock ?? "in-stock",
    releasedAt: draft.releasedAt ?? "2025-09-01",
    limited: draft.limited ?? false,
    featured: draft.featured ?? false,
    bestSeller: draft.bestSeller ?? false,
    options: draft.options ?? [],
    features: draft.features ?? [
      "Designed in-house by the GVRZE studio",
      "Bronze foil emblem",
      "Ships within India",
    ],
    specs: draft.specs ?? [],
    tags: draft.tags ?? [],
    comingSoon,
  };
}

const APPAREL_SIZES: ProductOption = {
  label: "Size",
  values: ["S", "M", "L", "XL", "XXL"],
};

const TSHIRT_SIZES: ProductOption = {
  label: "Size",
  values: ["S", "M", "L", "XL", "XXL"],
};

const APPAREL_COLOURS: ProductOption = {
  label: "Colour",
  values: ["Charcoal", "Deep space", "Bronze sand"],
};

export { LISTING_HIDDEN_PRODUCT_SLUGS };

export function isProductListed(product: Pick<Product, "slug">): boolean {
  return (
    !isStorefrontUnlistedSlug(product.slug) &&
    !isRetiredProductSlug(product.slug) &&
    !isBasicsCompositeParentSlug(product.slug)
  );
}

export function isPurchaseLocked(
  product: Pick<Product, "comingSoon" | "category" | "slug">,
): boolean {
  return isPurchaseLockedProduct(product);
}

const STOREFRONT_TEE_RANK: Record<
  string,
  { popularity: number; reviews: number; rating: number; bestSeller?: boolean }
> = {
  "cherry-blossom-tshirt": { popularity: 90, reviews: 64, rating: 4.9, bestSeller: true },
  "orbit-tshirt": { popularity: 85, reviews: 48, rating: 4.8 },
  "golden-arc-tshirt": { popularity: 82, reviews: 36, rating: 4.8 },
  ignite: { popularity: 88, reviews: 12, rating: 4.9, bestSeller: false },
  eden: { popularity: 87, reviews: 10, rating: 4.9, bestSeller: false },
  pace: { popularity: 86, reviews: 8, rating: 4.9, bestSeller: false },
  eclipse: { popularity: 85, reviews: 8, rating: 4.9, bestSeller: true },
  vanta: { popularity: 84, reviews: 4, rating: 4.9, bestSeller: false },
  monogram: { popularity: 83, reviews: 2, rating: 4.9, bestSeller: false },
  earthform: { popularity: 82, reviews: 2, rating: 4.9, bestSeller: false },
  flux: { popularity: 81, reviews: 1, rating: 4.9, bestSeller: false },
  vertical: { popularity: 80, reviews: 1, rating: 4.9, bestSeller: false },
};

function rankKeyForTeeSlug(slug: string): string {
  return parentSlugFromColorVariant(slug) ?? slug;
}

function storefrontTeeDraft(tee: StorefrontTeeProduct): Draft {
  const rank = STOREFRONT_TEE_RANK[rankKeyForTeeSlug(tee.id)];
  const colourValues =
    tee.enableColorSelector && (tee.colors?.length ?? 0) > 1
      ? (tee.colors?.map((color) => color.label) ?? [])
      : tee.defaultColour
        ? [tee.defaultColour.label]
        : [];
  return {
    slug: tee.id,
    name: tee.name,
    tagline: tee.description.slice(0, 140),
    description: tee.description,
    category: "tshirts",
    price: storefrontTeePriceMinor(tee),
    compareAt: gstoreTeeCompareAtMinorForSlug(tee.id),
    credits: storefrontTeeCredits(tee),
    rating: rank?.rating ?? 4.8,
    reviews: rank?.reviews ?? 48,
    popularity: rank?.popularity ?? 80,
    bestSeller: rank?.bestSeller ?? true,
    featured: true,
    options: colourValues.length
      ? [TSHIRT_SIZES, { label: "Colour", values: colourValues }]
      : [TSHIRT_SIZES],
    tags: ["apparel", "graphic", "signature", "t-shirt"],
  };
}

export const PRODUCTS: readonly Product[] = [
  // Storefront signature tees — sourced from STOREFRONT_TEES so browse,
  // search, and category shelves stay in sync with product detail pages.
  ...STOREFRONT_TEES.map((tee) => make(storefrontTeeDraft(tee))),
  // Composite BASICS parents — unlisted; kept for legacy carts and orders.
  ...STOREFRONT_TEE_SOURCE.filter((tee) => isBasicsCompositeParentSlug(tee.id)).map((tee) =>
    make(storefrontTeeDraft(tee)),
  ),

  make({
    slug: everyPointHoodieMerch?.id ?? "hoodie-every-point-has-a-story",
    name: everyPointHoodieMerch?.title ?? "EVERY POINT HAS A STORY",
    tagline: everyPointHoodieMerch?.tagline ?? "Every mapped point carries a story.",
    description: everyPointHoodieMerch?.tagline ?? "Every mapped point carries a story.",
    category: "hoodies",
    price: 549_900,
    credits: everyPointHoodieMerch?.credits ?? 700,
    rating: 4.9,
    reviews: 178,
    popularity: 95,
    bestSeller: true,
    featured: true,
    options: [APPAREL_SIZES, APPAREL_COLOURS],
    features: [
      "420 gsm brushed fleece",
      "Lookbook print across the garment",
      "Double-lined hood with metal tips",
    ],
    specs: [
      { label: "Material", value: "80% cotton / 20% recycled polyester" },
      { label: "Weight", value: "420 gsm" },
      { label: "Fit", value: "Oversized" },
    ],
    tags: ["apparel", "winter", "bestseller"],
  }),
  make({
    slug: "explore-the-unknown",
    name: "EXPLORE THE UNKNOWN",
    tagline:
      "Heavyweight explorer hoodie featuring a world map and compass-inspired design for the journey beyond the familiar.",
    category: "hoodies",
    price: 8_200,
    credits: 820,
    rating: 4.9,
    reviews: 178,
    popularity: 95,
    options: [APPAREL_SIZES, APPAREL_COLOURS],
    features: [
      "420 gsm brushed fleece",
      "World map and compass artwork across the back",
      "Double-lined hood with metal tips",
    ],
    specs: [
      { label: "Material", value: "80% cotton / 20% recycled polyester" },
      { label: "Weight", value: "420 gsm" },
      { label: "Fit", value: "Oversized" },
    ],
    tags: ["apparel", "winter", "bestseller"],
  }),
  make({
    slug: "expedition-zip-hoodie",
    name: "Expedition Zip Hoodie",
    tagline: "Full-zip, field-ready, bronze pull.",
    category: "hoodies",
    price: 8_600,
    credits: 860,
    rating: 4.7,
    reviews: 84,
    popularity: 71,
    options: [APPAREL_SIZES],
    tags: ["apparel", "winter"],
  }),
  make({
    slug: "cartographer-cap",
    name: "Cartographer Cap",
    tagline: "Six-panel, embroidered emblem, bronze eyelets.",
    category: "caps",
    price: 2_800,
    credits: 280,
    rating: 4.6,
    reviews: 120,
    popularity: 80,
    options: [{ label: "Colour", values: ["Charcoal", "Deep space"] }],
    tags: ["headwear"],
  }),
  make({
    slug: "polar-beanie",
    name: "Polar Beanie",
    tagline: "Ribbed wool for the coldest latitudes.",
    category: "caps",
    price: 2_400,
    credits: 240,
    rating: 4.4,
    reviews: 39,
    popularity: 52,
    stock: "low",
    tags: ["headwear", "winter"],
  }),
  make({
    slug: "old-world-mug",
    name: "Old World Mug",
    tagline: "Glazed ceramic with an antique projection.",
    category: "mugs",
    price: 2_200,
    credits: 220,
    rating: 4.7,
    reviews: 143,
    popularity: 90,
    features: ["350 ml stoneware", "Dishwasher and microwave safe", "Hand-glazed bronze rim"],
    specs: [
      { label: "Capacity", value: "350 ml" },
      { label: "Material", value: "Stoneware" },
    ],
    tags: ["desk", "gift"],
  }),
  make({
    slug: "expedition-enamel-mug",
    name: "Expedition Enamel Mug",
    tagline: "Camp-grade enamel with a bronze rim.",
    category: "mugs",
    price: 2_600,
    credits: 260,
    rating: 4.5,
    reviews: 58,
    popularity: 85,
    tags: ["desk", "outdoor"],
  }),
  make({
    slug: "orbital-horizon-mug",
    name: "Orbital Horizon Mug",
    tagline:
      "A deep charcoal mug featuring an elegant planetary arc, fine orbital lines and a subtle GVRZE mark.",
    description:
      "A deep charcoal mug featuring an elegant planetary arc, fine orbital lines and a subtle GVRZE mark.",
    category: "mugs",
    price: 1_500,
    credits: 200,
    rating: 4.6,
    reviews: 72,
    popularity: 80,
    features: ["350 ml stoneware", "Dishwasher and microwave safe", "Bronze rim detailing"],
    specs: [
      { label: "Capacity", value: "350 ml" },
      { label: "Material", value: "Stoneware" },
    ],
    tags: ["desk", "gift"],
  }),
  make({
    slug: "celestial-meridian-mug",
    name: "Celestial Meridian Mug",
    tagline:
      "A refined celestial design with sweeping orbital lines, a central star motif and the GVRZE mark.",
    description:
      "A refined celestial design with sweeping orbital lines, a central star motif and the GVRZE mark.",
    category: "mugs",
    price: 1_500,
    credits: 200,
    rating: 4.7,
    reviews: 96,
    popularity: 75,
    features: ["350 ml stoneware", "Dishwasher and microwave safe", "Bronze rim detailing"],
    specs: [
      { label: "Capacity", value: "350 ml" },
      { label: "Material", value: "Stoneware" },
    ],
    tags: ["desk", "gift"],
  }),
  make({
    slug: "terra-contour-mug",
    name: "Terra Contour Mug",
    tagline:
      "A dark, sophisticated mug inspired by topographic contours, with flowing terrain lines and bronze detailing.",
    description:
      "A dark, sophisticated mug inspired by topographic contours, with flowing terrain lines and bronze detailing.",
    category: "mugs",
    price: 1_500,
    credits: 200,
    rating: 4.5,
    reviews: 64,
    popularity: 70,
    features: ["350 ml stoneware", "Dishwasher and microwave safe", "Bronze rim detailing"],
    specs: [
      { label: "Capacity", value: "350 ml" },
      { label: "Material", value: "Stoneware" },
    ],
    tags: ["desk", "gift"],
  }),
  make({
    slug: "golden-atlas-mug",
    name: "Golden Atlas Mug",
    tagline:
      "A premium world-map design featuring detailed continents in warm bronze against a deep charcoal finish.",
    description:
      "A premium world-map design featuring detailed continents in warm bronze against a deep charcoal finish.",
    category: "mugs",
    price: 1_500,
    credits: 200,
    rating: 4.8,
    reviews: 88,
    popularity: 65,
    features: ["350 ml stoneware", "Dishwasher and microwave safe", "Bronze rim detailing"],
    specs: [
      { label: "Capacity", value: "350 ml" },
      { label: "Material", value: "Stoneware" },
    ],
    tags: ["desk", "gift"],
  }),
  make({
    slug: "flag-sticker-pack",
    name: "Flag Sticker Pack",
    tagline: "Fifty die-cut flags, weatherproof vinyl.",
    description:
      "A studio sheet of fifty die-cut national flags on weatherproof vinyl. Built for laptops, bottles and field notebooks — UV-stable ink, kiss-cut edges and a residue-light adhesive.",
    category: "stickers",
    price: 120_000,
    credits: 120,
    rating: 4.8,
    reviews: 302,
    popularity: 90,
    features: [
      "50 die-cut vinyl stickers",
      "UV and water resistant",
      "Laptop-safe adhesive",
      "Printed with the GVRZE flag archive",
    ],
    specs: [
      { label: "Finish", value: "Gloss vinyl" },
      { label: "Count", value: "50 stickers" },
    ],
    tags: ["flags", "gift"],
  }),
  make({
    slug: "continent-sticker-set",
    name: "Continent Sticker Set",
    tagline: "Seven landmasses, matte finish.",
    description:
      "Seven matte continent silhouettes — Africa, Antarctica, Asia, Europe, North America, Oceania and South America — cut as individual vinyl pieces for maps, journals and desk kits.",
    category: "stickers",
    price: 99_900,
    credits: 90,
    rating: 4.4,
    reviews: 88,
    popularity: 85,
    features: [
      "Seven continent silhouettes",
      "Matte vinyl, scratch resistant",
      "Precision-cut landmass edges",
    ],
    specs: [
      { label: "Finish", value: "Matte vinyl" },
      { label: "Count", value: "7 stickers" },
    ],
    tags: ["continents", "maps"],
  }),
  make({
    slug: "different-by-default",
    name: "DIFFERENT BY DEFAULT",
    tagline: "Not made to fit in.",
    description:
      "For the ones who were never built to blend in. A little rebellious, a little unpredictable, and completely unapologetic. These stickers bring personality to everything they touch.",
    category: "stickers",
    price: 15_000,
    credits: 150,
    rating: 4.8,
    reviews: 12,
    popularity: 94,
    stock: "in-stock",
    bestSeller: true,
    featured: true,
    features: [
      "Bold retro-inspired illustrations",
      "Statement typography and playful graphics",
      "Perfect for laptops, journals, bottles and everyday accessories",
      "A collection for people who do things differently",
    ],
    specs: [
      { label: "Format", value: "Die-cut vinyl sticker sheet" },
      { label: "Price", value: "₹150 per collection" },
    ],
    tags: ["stickers", "streetwear", "lifestyle"],
  }),
  make({
    slug: "off-the-map",
    name: "OFF THE MAP",
    tagline: "Take the scenic route.",
    description:
      "Somewhere between getting lost and finding yourself. Inspired by exploration, cosmic adventures and spontaneous detours, this collection is made for people who never stop discovering.",
    category: "stickers",
    price: 15_000,
    credits: 150,
    rating: 4.8,
    reviews: 10,
    popularity: 93,
    stock: "in-stock",
    featured: true,
    features: [
      "Travel and adventure-inspired artwork",
      "Space, exploration and planet-themed illustrations",
      "Vintage-inspired sticker aesthetics",
      "Perfect for travel journals, laptops and everyday carry",
    ],
    specs: [
      { label: "Format", value: "Die-cut vinyl sticker sheet" },
      { label: "Price", value: "₹150 per collection" },
    ],
    tags: ["stickers", "exploration", "travel"],
  }),
  make({
    slug: "main-character-energy",
    name: "MAIN CHARACTER ENERGY",
    tagline: "Your vibe. Your rules.",
    description:
      "Because life is too short to be predictable. From chaotic one-liners to unapologetic expressions, this collection brings your personality front and centre. A little dramatic, slightly chaotic, and absolutely iconic.",
    category: "stickers",
    price: 15_000,
    credits: 150,
    rating: 4.7,
    reviews: 9,
    popularity: 92,
    stock: "in-stock",
    bestSeller: true,
    features: [
      "Fun, quirky and expressive illustrations",
      "Humorous statement stickers",
      "Bold typography and playful graphics",
      "Made for people with main-character energy",
    ],
    specs: [
      { label: "Format", value: "Die-cut vinyl sticker sheet" },
      { label: "Price", value: "₹150 per collection" },
    ],
    tags: ["stickers", "humor", "lifestyle"],
  }),
  make({
    slug: "the-random-archive",
    name: "THE RANDOM ARCHIVE",
    tagline: "A little bit of everything.",
    description:
      "A collection of random obsessions, everyday moods and things that just make sense. From nostalgic objects to unexpected aesthetics, every sticker has its own personality.",
    category: "stickers",
    price: 15_000,
    credits: 150,
    rating: 4.7,
    reviews: 8,
    popularity: 91,
    stock: "in-stock",
    features: [
      "Nostalgic and lifestyle-inspired illustrations",
      "Fun everyday objects and expressive artwork",
      "Colourful, quirky visual elements",
      "Perfect for personalising your everyday essentials",
    ],
    specs: [
      { label: "Format", value: "Die-cut vinyl sticker sheet" },
      { label: "Price", value: "₹150 per collection" },
    ],
    tags: ["stickers", "nostalgia", "lifestyle"],
  }),
  make({
    slug: "bronze-world-map-poster",
    name: "Bronze World Map Poster",
    tagline: "Archival print, 70 × 50 cm.",
    category: "posters",
    price: 4_500,
    compareAt: 5_200,
    credits: 450,
    rating: 4.9,
    reviews: 167,
    popularity: 92,
    featured: true,
    features: [
      "Giclée print on 250 gsm archival stock",
      "Bronze ink detailing",
      "Ships in a rigid tube",
    ],
    specs: [
      { label: "Size", value: "70 × 50 cm" },
      { label: "Stock", value: "250 gsm matte archival" },
    ],
    tags: ["wall", "cartography"],
  }),
  make({
    slug: "night-sky-poster",
    name: "Night Sky Poster",
    tagline: "The Milky Way as seen from the equator.",
    category: "posters",
    price: 4_200,
    credits: 420,
    rating: 4.6,
    reviews: 47,
    popularity: 55,
    tags: ["wall", "space"],
  }),
  make({
    slug: "tectonic-plates-poster",
    name: "Tectonic Plates Poster",
    tagline: "Every plate boundary, annotated.",
    category: "posters",
    price: 4_200,
    credits: 420,
    rating: 4.7,
    reviews: 36,
    popularity: 49,
    stock: "preorder",
    tags: ["wall", "geology"],
  }),
  make({
    slug: "field-notebook",
    name: "Atlas Encyclopedia",
    tagline:
      "A premium illustrated atlas featuring detailed maps, geography and the world’s most fascinating places.",
    description:
      "A premium illustrated atlas featuring detailed maps, geography and the world’s most fascinating places.",
    category: "accessories",
    comingSoon: true,
    popularity: 76,
    features: [
      "Illustrated world maps",
      "Premium hardcover binding",
      "Studio photography forthcoming",
    ],
    tags: ["desk", "study", "atlas"],
  }),
  make({
    slug: "desk-globe-mini",
    name: "Mini Desk Globe",
    tagline: "12 cm desk globe with a bronze meridian.",
    category: "accessories",
    price: 9_800,
    credits: 980,
    rating: 4.9,
    reviews: 28,
    popularity: 70,
    limited: true,
    stock: "preorder",
    specs: [
      { label: "Diameter", value: "12 cm" },
      { label: "Base", value: "Solid brass" },
    ],
    tags: ["collectible", "desk", "limited"],
  }),
  make({
    slug: "crystal-earth-globe",
    name: "Crystal Earth Globe",
    tagline: "A premium acrylic globe with detailed world map and golden meridian.",
    category: "accessories",
    price: 7_700,
    credits: 770,
    rating: 4.8,
    reviews: 34,
    popularity: 88,
    tags: ["collectible", "desk", "globe"],
  }),
  make({
    slug: "vintage-world-globe",
    name: "Vintage World Globe",
    tagline: "A classic world globe with detailed political map and wooden base.",
    category: "accessories",
    price: 4_700,
    credits: 470,
    rating: 4.7,
    reviews: 41,
    popularity: 84,
    tags: ["collectible", "desk", "globe"],
  }),
  make({
    slug: "blue-ocean-globe",
    name: "Blue Ocean Globe",
    tagline: "A modern blue ocean globe with premium detailing and wooden base.",
    category: "accessories",
    price: 4_700,
    credits: 470,
    rating: 4.7,
    reviews: 29,
    popularity: 82,
    bestSeller: true,
    tags: ["collectible", "desk", "globe"],
  }),
  // -------------------------------------------------------------- digital
  make({
    slug: "capitals-mastery-pack",
    name: "Capitals Mastery Pack",
    tagline: "600 questions covering every capital city.",
    category: "quiz-packs",
    price: 900,
    credits: 90,
    rating: 4.8,
    reviews: 421,
    popularity: 97,
    featured: true,
    features: ["600 curated questions", "Adaptive difficulty", "Unlocks instantly, yours forever"],
    specs: [
      { label: "Questions", value: "600" },
      { label: "Difficulty", value: "Easy to expert" },
      { label: "Delivery", value: "Instant unlock" },
    ],
    tags: ["capitals", "instant"],
  }),
  make({
    slug: "flags-of-the-world-pack",
    name: "Flags of the World Pack",
    tagline: "Every sovereign flag, plus the tricky territories.",
    category: "quiz-packs",
    price: 900,
    credits: 90,
    rating: 4.9,
    reviews: 388,
    popularity: 96,
    tags: ["flags", "instant"],
  }),
  make({
    slug: "rivers-and-lakes-pack",
    name: "Rivers & Lakes Pack",
    tagline: "Trace the world's water from source to mouth.",
    category: "quiz-packs",
    price: 800,
    credits: 80,
    rating: 4.6,
    reviews: 133,
    popularity: 72,
    tags: ["hydrology"],
  }),
  make({
    slug: "mountains-and-peaks-pack",
    name: "Mountains & Peaks Pack",
    tagline: "Ranges, summits and the passes between them.",
    category: "quiz-packs",
    price: 800,
    credits: 80,
    rating: 4.5,
    reviews: 97,
    popularity: 64,
    tags: ["geology"],
  }),
  make({
    slug: "world-heritage-pack",
    name: "World Heritage Pack",
    tagline: "300 protected sites and why they matter.",
    category: "quiz-packs",
    price: 1_000,
    credits: 100,
    rating: 4.7,
    reviews: 118,
    popularity: 69,
    tags: ["culture", "heritage"],
  }),
  make({
    slug: "europe-learning-path",
    name: "Europe Learning Path",
    tagline: "Twelve guided lessons across the continent.",
    category: "learning-packs",
    price: 1_900,
    credits: 190,
    rating: 4.8,
    reviews: 156,
    popularity: 88,
    featured: true,
    features: [
      "12 guided lessons",
      "Checkpoint quizzes after each module",
      "Printable revision sheets",
    ],
    tags: ["europe", "study"],
  }),
  make({
    slug: "africa-learning-path",
    name: "Africa Learning Path",
    tagline: "Fifty-four countries, one structured route.",
    category: "learning-packs",
    price: 1_900,
    credits: 190,
    rating: 4.7,
    reviews: 102,
    popularity: 78,
    tags: ["africa", "study"],
  }),
  make({
    slug: "asia-learning-path",
    name: "Asia Learning Path",
    tagline: "From the Levant to the Pacific rim.",
    category: "learning-packs",
    price: 1_900,
    credits: 190,
    rating: 4.6,
    reviews: 88,
    popularity: 73,
    tags: ["asia", "study"],
  }),
  make({
    slug: "japan-collection",
    name: "Japan Collection",
    tagline: "Prefectures, peaks, islands and cities.",
    category: "country-collections",
    price: 700,
    credits: 70,
    rating: 4.8,
    reviews: 144,
    popularity: 82,
    tags: ["japan", "country"],
  }),
  make({
    slug: "brazil-collection",
    name: "Brazil Collection",
    tagline: "States, basins and the Amazon in detail.",
    category: "country-collections",
    price: 700,
    credits: 70,
    rating: 4.6,
    reviews: 71,
    popularity: 61,
    tags: ["brazil", "country"],
  }),
  make({
    slug: "india-collection",
    name: "India Collection",
    tagline: "States, rivers, ranges and heritage sites.",
    category: "country-collections",
    price: 700,
    credits: 70,
    rating: 4.7,
    reviews: 129,
    popularity: 79,
    tags: ["india", "country"],
  }),
  make({
    slug: "norway-collection",
    name: "Norway Collection",
    tagline: "Fjords, counties and the Arctic north.",
    category: "country-collections",
    price: 700,
    credits: 70,
    rating: 4.5,
    reviews: 42,
    popularity: 47,
    tags: ["norway", "country"],
  }),
  make({
    slug: "climate-zones-theme",
    name: "Climate Zones Theme Pack",
    tagline: "Köppen classification made playable.",
    category: "theme-packs",
    price: 1_100,
    credits: 110,
    rating: 4.6,
    reviews: 64,
    popularity: 57,
    tags: ["climate"],
  }),
  make({
    slug: "borders-and-enclaves-theme",
    name: "Borders & Enclaves Theme Pack",
    tagline: "The strangest lines humans ever drew.",
    category: "theme-packs",
    price: 1_100,
    credits: 110,
    rating: 4.9,
    reviews: 87,
    popularity: 75,
    limited: true,
    tags: ["borders", "limited"],
  }),
  make({
    slug: "time-zones-theme",
    name: "Time Zones Theme Pack",
    tagline: "UTC offsets, oddities and the date line.",
    category: "theme-packs",
    price: 1_000,
    credits: 100,
    rating: 4.4,
    reviews: 38,
    popularity: 44,
    tags: ["time"],
  }),
  make({
    slug: "geoverze-atlas-pdf",
    name: "GVRZE Atlas (PDF)",
    tagline: "220 pages of bronze cartography, print ready.",
    category: "premium-resources",
    price: 2_400,
    compareAt: 3_000,
    credits: 240,
    rating: 4.9,
    reviews: 209,
    popularity: 91,
    featured: true,
    features: ["220 pages, vector maps", "Print-ready at A3", "Free updates for a year"],
    specs: [
      { label: "Format", value: "PDF, 180 MB" },
      { label: "Pages", value: "220" },
    ],
    tags: ["atlas", "download"],
  }),
  make({
    slug: "teacher-worksheet-bundle",
    name: "Teacher Worksheet Bundle",
    tagline: "Sixty classroom sheets with answer keys.",
    category: "premium-resources",
    price: 3_600,
    credits: null,
    rating: 4.8,
    reviews: 54,
    popularity: 59,
    features: ["60 worksheets", "Answer keys included", "Classroom licence for 35 students"],
    tags: ["teaching", "download"],
  }),
  make({
    slug: "country-dataset-csv",
    name: "Country Dataset (CSV)",
    tagline: "195 countries, 40 verified fields each.",
    category: "premium-resources",
    price: 1_800,
    credits: null,
    rating: 4.5,
    reviews: 31,
    popularity: 40,
    tags: ["data", "download"],
  }),
  // -------------------------------------------------------------- rewards
  make({
    slug: "avatar-navigator",
    name: "Navigator Avatar",
    tagline: "Bronze-plated explorer portrait.",
    category: "avatars",
    price: null,
    credits: 40,
    rating: 4.7,
    reviews: 88,
    popularity: 85,
    features: [
      "Applies to your profile instantly",
      "Visible on leaderboards",
      "Reversible any time",
    ],
    tags: ["profile", "credits"],
  }),
  make({
    slug: "avatar-astronomer",
    name: "Astronomer Avatar",
    tagline: "For the ones who read the sky first.",
    category: "avatars",
    price: null,
    credits: 55,
    rating: 4.6,
    reviews: 51,
    popularity: 66,
    tags: ["profile", "credits"],
  }),
  make({
    slug: "badge-continental-sweep",
    name: "Continental Sweep Badge",
    tagline: "Display honour for clearing every continent.",
    category: "badges",
    price: null,
    credits: 65,
    rating: 4.8,
    reviews: 44,
    popularity: 72,
    limited: true,
    tags: ["honour", "credits", "limited"],
  }),
  make({
    slug: "badge-streak-keeper",
    name: "Streak Keeper Badge",
    tagline: "Shown beside your name for 90 days.",
    category: "badges",
    price: null,
    credits: 35,
    rating: 4.5,
    reviews: 62,
    popularity: 64,
    tags: ["honour", "credits"],
  }),
  make({
    slug: "frame-bronze-meridian",
    name: "Bronze Meridian Frame",
    tagline: "Machined bronze ring for your avatar.",
    category: "frames",
    price: null,
    credits: 50,
    rating: 4.9,
    reviews: 97,
    popularity: 89,
    featured: true,
    tags: ["profile", "credits"],
  }),
  make({
    slug: "frame-obsidian-edge",
    name: "Obsidian Edge Frame",
    tagline: "Matte black with a single bronze notch.",
    category: "frames",
    price: null,
    credits: 45,
    rating: 4.6,
    reviews: 40,
    popularity: 58,
    tags: ["profile", "credits"],
  }),
  make({
    slug: "theme-deep-space",
    name: "Deep Space Theme",
    tagline: "Darker interface, brighter starfield.",
    category: "themes",
    price: null,
    credits: 75,
    rating: 4.8,
    reviews: 73,
    popularity: 81,
    tags: ["interface", "credits"],
  }),
  make({
    slug: "theme-sandstone",
    name: "Sandstone Theme",
    tagline: "Warm desert light over the same bronze.",
    category: "themes",
    price: null,
    credits: 70,
    rating: 4.4,
    reviews: 29,
    popularity: 46,
    stock: "low",
    tags: ["interface", "credits"],
  }),
  make({
    slug: "iphone-duo",
    name: "iPhone Duo",
    tagline: "Twin midnight devices, bronze-lit glass.",
    description:
      "A paired midnight set in studio light — claimed with credits, finished in the same charcoal-and-bronze language as the rest of Gstore.",
    category: "prizes",
    price: null,
    credits: 15_000,
    rating: 4.9,
    reviews: 12,
    popularity: 91,
    features: ["Credit redemption", "Ships after claim confirmation", "Limited allocation"],
    tags: ["hardware", "credits", "limited"],
  }),
  make({
    slug: "ps5",
    name: "PS5",
    tagline: "Black Edition console. Play without limits.",
    description:
      "PlayStation 5 Black Edition in a bronze-lit studio field — a high-credit prize for explorers who have earned the expedition.",
    category: "prizes",
    price: null,
    credits: 10_000,
    rating: 4.9,
    reviews: 8,
    popularity: 93,
    features: ["Credit redemption", "Ships after claim confirmation", "Limited allocation"],
    tags: ["hardware", "credits", "limited"],
  }),
  make({
    slug: GTA_VI_REWARD_SLUG,
    name: "GTA VI",
    tagline: "Enter the world of Grand Theft Auto VI. An upcoming special reward for GVRZE explorers.",
    description:
      "Enter the world of Grand Theft Auto VI. An upcoming special reward for GVRZE explorers.",
    category: "prizes",
    price: null,
    credits: GTA_VI_REWARD_CREDITS,
    comingSoon: true,
    rating: 4.9,
    reviews: 0,
    popularity: 88,
    stock: "preorder",
    features: [],
    tags: ["game", "credits", "coming-soon"],
  }),
  make({
    slug: "boost-double-xp",
    name: "Double XP Boost",
    tagline: "Two hours of doubled experience.",
    category: "boosts",
    price: null,
    credits: 25,
    rating: 4.3,
    reviews: 18,
    popularity: 38,
    stock: "sold-out",
    features: ["Doubles XP for two hours", "Stacks with streak bonuses", "Restocks weekly"],
    tags: ["gameplay", "credits"],
  }),
];

export function productBySlug(slug: string): Product | undefined {
  const direct = PRODUCTS.find((p) => p.slug === slug);
  if (direct) return direct;
  const canonical = canonicalStorefrontTeeSlug(slug);
  if (canonical === slug) return undefined;
  return PRODUCTS.find((p) => p.slug === canonical);
}

export function productById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function productsInCategory(id: string): readonly Product[] {
  return PRODUCTS.filter((p) => p.category === id && isProductListed(p));
}

export function productsInGroup(group: StoreGroupId): readonly Product[] {
  return PRODUCTS.filter((p) => p.group === group);
}

/** Same-category neighbours, falling back to the same group. */
export function relatedProducts(
  product: Product,
  limit = 4,
  options?: { includeLookbook?: boolean },
): readonly Product[] {
  const eligible = (p: Product) =>
    p.slug !== product.slug &&
    isProductListed(p) &&
    (options?.includeLookbook || !isPurchaseLocked(p));
  const sameCategory = PRODUCTS.filter((p) => eligible(p) && p.category === product.category);
  const sameGroup = PRODUCTS.filter(
    (p) => eligible(p) && p.group === product.group && p.category !== product.category,
  );
  return [...sameCategory, ...sameGroup].slice(0, limit);
}
