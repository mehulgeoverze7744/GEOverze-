import { cartLineIdForProduct, defaultOptions } from "@/features/store/lib/cart";
import { resolveStoreProduct } from "@/features/store/lib/resolveStoreProduct";
import type { WishlistItem } from "@/features/store/lib/wishlist-types";
import { readMigratingValue } from "@/lib/persist-key-migration";

export type PersistedStoreSnapshot = {
  wishlistItems: WishlistItem[];
  recentlyViewed: string[];
  recentSearches: string[];
};

const STORAGE_PREFIX = "gvrze.store.v2";

const EMPTY_SNAPSHOT: PersistedStoreSnapshot = {
  wishlistItems: [],
  recentlyViewed: [],
  recentSearches: [],
};

export function storePersistKey(scope: string) {
  return `${STORAGE_PREFIX}.${scope}`;
}

let activeScope = "anon";

export function getActiveStorePersistScope() {
  return activeScope;
}

function normalizeRecentSearches(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 10);
}

function wishlistItemsFromLegacySlugs(slugs: unknown): WishlistItem[] {
  if (!Array.isArray(slugs)) return [];
  const items: WishlistItem[] = [];
  const seen = new Set<string>();
  for (const slug of slugs) {
    if (typeof slug !== "string") continue;
    const product = resolveStoreProduct(slug);
    if (!product) continue;
    const options = defaultOptions(product);
    const id = cartLineIdForProduct(product, options);
    if (seen.has(id)) continue;
    items.push({ id, slug: product.slug, options, quantity: 1 });
    seen.add(id);
  }
  return items;
}

function normalizeWishlistItems(
  rawItems: unknown,
  legacySlugs: unknown,
): WishlistItem[] {
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    const items: WishlistItem[] = [];
    for (const row of rawItems) {
      if (!row || typeof row !== "object") continue;
      const entry = row as Partial<WishlistItem>;
      if (typeof entry.id !== "string" || typeof entry.slug !== "string") continue;
      const options =
        entry.options && typeof entry.options === "object"
          ? (entry.options as Record<string, string>)
          : {};
      const quantity =
        typeof entry.quantity === "number" && entry.quantity > 0 ? entry.quantity : 1;
      items.push({ id: entry.id, slug: entry.slug, options, quantity });
    }
    if (items.length > 0) return items;
  }
  return wishlistItemsFromLegacySlugs(legacySlugs);
}

function readPersistedSnapshot(scope: string): PersistedStoreSnapshot | null {
  try {
    const raw = readMigratingValue(localStorage, storePersistKey(scope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      state?: PersistedStoreSnapshot & { wishlist?: string[] };
      wishlist?: string[];
    };
    const state = parsed.state ?? (parsed as unknown as PersistedStoreSnapshot & { wishlist?: string[] });
    if (!state || typeof state !== "object") return null;
    return {
      wishlistItems: normalizeWishlistItems(state.wishlistItems, state.wishlist ?? parsed.wishlist),
      recentlyViewed: Array.isArray(state.recentlyViewed) ? state.recentlyViewed : [],
      recentSearches: normalizeRecentSearches(state.recentSearches),
    };
  } catch {
    return null;
  }
}

function writePersistedSnapshot(scope: string, snapshot: PersistedStoreSnapshot) {
  localStorage.setItem(
    storePersistKey(scope),
    JSON.stringify({
      state: snapshot,
      version: 4,
    }),
  );
}

/** Persist in-memory store fields under the active scope key. */
export function persistActiveStoreSnapshot(snapshot: PersistedStoreSnapshot) {
  writePersistedSnapshot(activeScope, snapshot);
}

/**
 * Switch persisted store scope without merging unrelated users.
 * Outgoing scope is flushed; incoming scope is loaded or reset to empty.
 */
export function switchStorePersistScope(nextScope: string, snapshot?: PersistedStoreSnapshot) {
  if (activeScope === nextScope) return;

  if (snapshot) {
    writePersistedSnapshot(activeScope, snapshot);
  }

  activeScope = nextScope;
}

export function loadStoreSnapshotForActiveScope(): PersistedStoreSnapshot {
  return readPersistedSnapshot(activeScope) ?? EMPTY_SNAPSHOT;
}

/** One-time lift from legacy single-key storage into the anon scope. */
export function readLegacyStoreSnapshot(): PersistedStoreSnapshot | null {
  try {
    const raw = readMigratingValue(localStorage, "gvrze.store");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      state?: PersistedStoreSnapshot & { wishlist?: string[] };
    };
    const state = parsed.state ?? (parsed as unknown as PersistedStoreSnapshot & { wishlist?: string[] });
    if (!state || typeof state !== "object") return null;
    return {
      wishlistItems: normalizeWishlistItems(state.wishlistItems, state.wishlist),
      recentlyViewed: Array.isArray(state.recentlyViewed) ? state.recentlyViewed : [],
      recentSearches: normalizeRecentSearches(state.recentSearches),
    };
  } catch {
    return null;
  }
}

export { EMPTY_SNAPSHOT as emptyStoreSnapshot };