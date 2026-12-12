/**
 * Gstore taxonomy.
 *
 * One source of truth for groups, categories and facet options so the
 * storefront, browse filters and category shelves never drift apart.
 */
import {
  Award,
  BadgeCheck,
  BookOpen,
  Compass,
  Frame,
  Globe2,
  GraduationCap,
  Layers,
  type LucideIcon,
  Map,
  Package,
  Palette,
  Shirt,
  Sparkles,
  Sticker,
  Coffee,
  Crown,
  Zap,
} from "lucide-react";

export type StoreGroupId = "merch" | "digital" | "rewards" | "more";

export type StoreCategoryId =
  | "tshirts"
  | "hoodies"
  | "caps"
  | "mugs"
  | "stickers"
  | "posters"
  | "accessories"
  | "quiz-packs"
  | "learning-packs"
  | "country-collections"
  | "theme-packs"
  | "premium-resources"
  | "avatars"
  | "badges"
  | "frames"
  | "themes"
  | "boosts"
  | "prizes";

export type StoreGroup = {
  id: StoreGroupId;
  label: string;
  blurb: string;
  icon: LucideIcon;
};

export const STORE_GROUPS: readonly StoreGroup[] = [
  {
    id: "merch",
    label: "Merchandise",
    blurb: "Wearables and desk objects cut from the GVRZE material language.",
    icon: Package,
  },
  {
    id: "digital",
    label: "Digital products",
    blurb: "Question packs, atlases and study material that unlock instantly.",
    icon: Layers,
  },
  {
    id: "rewards",
    label: "Rewards",
    blurb: "Profile finishes and collectibles you can claim with credits.",
    icon: Sparkles,
  },
  {
    id: "more",
    label: "More coming",
    blurb: "Print editions, classroom kits and season drops are in production.",
    icon: Compass,
  },
] as const;

export type StoreCategory = {
  id: StoreCategoryId;
  label: string;
  group: StoreGroupId;
  blurb: string;
  icon: LucideIcon;
  /** Hidden from purchase while the shelf is still a lookbook. */
  comingSoon?: boolean;
};

export const STORE_CATEGORIES: readonly StoreCategory[] = [
  {
    id: "tshirts",
    label: "T-shirts",
    group: "merch",
    blurb: "Heavyweight cotton, bronze prints.",
    icon: Shirt,
  },
  {
    id: "hoodies",
    label: "Hoodies",
    group: "merch",
    blurb: "Brushed fleece for long sessions.",
    icon: Shirt,
  },
  {
    id: "caps",
    label: "Caps",
    group: "merch",
    blurb: "Embroidered emblems, low profile.",
    icon: Crown,
    comingSoon: true,
  },
  {
    id: "mugs",
    label: "Mugs",
    group: "merch",
    blurb: "Enamel and ceramic, map glazed.",
    icon: Coffee,
    comingSoon: true,
  },
  {
    id: "stickers",
    label: "Stickers",
    group: "merch",
    blurb: "Die-cut vinyl, weatherproof.",
    icon: Sticker,
  },
  {
    id: "posters",
    label: "Posters",
    group: "merch",
    blurb: "Archival prints of the world.",
    icon: Map,
    comingSoon: true,
  },
  {
    id: "accessories",
    label: "Accessories",
    group: "merch",
    blurb: "Sticker collections, globes and desk pieces.",
    icon: Package,
  },
  {
    id: "quiz-packs",
    label: "Quiz packs",
    group: "digital",
    blurb: "Curated question sets by theme.",
    icon: Globe2,
  },
  {
    id: "learning-packs",
    label: "Learning packs",
    group: "digital",
    blurb: "Guided study across a region.",
    icon: GraduationCap,
  },
  {
    id: "country-collections",
    label: "Country collections",
    group: "digital",
    blurb: "Everything about one nation.",
    icon: BookOpen,
  },
  {
    id: "theme-packs",
    label: "Theme packs",
    group: "digital",
    blurb: "Flags, rivers, capitals, climate.",
    icon: Layers,
  },
  {
    id: "premium-resources",
    label: "Premium resources",
    group: "digital",
    blurb: "Atlases, datasets and worksheets.",
    icon: Award,
  },
  {
    id: "avatars",
    label: "Avatars",
    group: "rewards",
    blurb: "Exclusive explorer portraits.",
    icon: BadgeCheck,
  },
  { id: "badges", label: "Badges", group: "rewards", blurb: "Display-only honours.", icon: Award },
  {
    id: "frames",
    label: "Profile frames",
    group: "rewards",
    blurb: "Metal finishes for your profile.",
    icon: Frame,
  },
  {
    id: "themes",
    label: "Special themes",
    group: "rewards",
    blurb: "Alternate interface palettes.",
    icon: Palette,
  },
  {
    id: "boosts",
    label: "Quiz boosts",
    group: "rewards",
    blurb: "Score multipliers — arriving soon.",
    icon: Zap,
  },
  {
    id: "prizes",
    label: "Special Rewards",
    group: "rewards",
    blurb: "Signature hardware claimed with credits.",
    icon: Package,
  },
] as const;

export function categoryById(id: string): StoreCategory | undefined {
  return STORE_CATEGORIES.find((c) => c.id === id);
}

export function isComingSoonCategory(id: string): boolean {
  return categoryById(id)?.comingSoon === true;
}

export function categoryLabel(id: string): string {
  return categoryById(id)?.label ?? "Store";
}

export function categoryIcon(id: string): LucideIcon {
  return categoryById(id)?.icon ?? Package;
}

export function categoriesInGroup(group: StoreGroupId): readonly StoreCategory[] {
  return STORE_CATEGORIES.filter((c) => c.group === group);
}

/** Browse facets. `all` is always prepended by the UI. */
/** `min` / `max` are INR paise (same units as `Product.price` in the live catalogue). */
export const PRICE_BANDS = [
  { id: "under-1500", label: "Under ₹1,500", min: 0, max: 150_000 },
  { id: "1500-3500", label: "₹1,500 – ₹3,500", min: 150_000, max: 350_000 },
  { id: "3500-7500", label: "₹3,500 – ₹7,500", min: 350_000, max: 750_000 },
  { id: "7500-plus", label: "₹7,500+", min: 750_000, max: Number.POSITIVE_INFINITY },
] as const;

export type PriceBandId = (typeof PRICE_BANDS)[number]["id"];

export const CREDIT_FILTERS = [
  { id: "credits-accepted", label: "Credits accepted" },
  { id: "credits-only", label: "Credits only" },
  { id: "affordable", label: "Within my credits" },
] as const;

export type CreditFilterId = (typeof CREDIT_FILTERS)[number]["id"];

export const AVAILABILITY = [
  { id: "in-stock", label: "In stock" },
  { id: "low", label: "Low stock" },
  { id: "preorder", label: "Pre-order" },
  { id: "sold-out", label: "Sold out" },
] as const;

export type AvailabilityId = (typeof AVAILABILITY)[number]["id"];

export const STORE_SORTS = [
  { id: "popular", label: "Popular" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "rating", label: "Top rated" },
  { id: "credits-asc", label: "Fewest credits" },
] as const;

export type StoreSortId = (typeof STORE_SORTS)[number]["id"];

/** Collections / All Products shelf tiers — lower sorts first. */
export type BrowseMerchandisePriorityTier = 0 | 1 | 2;

/**
 * Merchandise priority for the All Products browse shelf (Collections nav).
 * New catalogue items with category `tshirts` automatically sort first.
 */
export function browseMerchandisePriorityTier(
  category: StoreCategoryId,
  group: StoreGroupId,
): BrowseMerchandisePriorityTier {
  if (category === "tshirts") return 0;
  if (category === "stickers" || category === "accessories") return 1;
  if (group === "merch") return 2;
  return 2;
}

/** Sticker collections are not washable — hide Washcare on PDP info tabs. */
export function productDetailShowsWashcareTab(category: StoreCategoryId): boolean {
  return category !== "stickers";
}
