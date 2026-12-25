/**
 * Gstore shopper state.
 *
 * Wishlist syncs to Supabase when authenticated; scoped localStorage caches per user.
 * Recently viewed and recent searches remain local per scope.
 * Credit balance and ownership are server-side.
 */
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

import { syncWishlistToggle } from "@/features/store/data/sync-store-wishlist";
import { cartLineIdForProduct, defaultOptions } from "@/features/store/lib/cart";
import {
  type WishlistItem,
  wishlistItemFromCartLine,
  wishlistItemFromProduct,
} from "@/features/store/lib/wishlist";
import { resolveStoreProduct } from "@/features/store/lib/resolveStoreProduct";
import {
  emptyStoreSnapshot,
  getActiveStorePersistScope,
  loadStoreSnapshotForActiveScope,
  persistActiveStoreSnapshot,
  readLegacyStoreSnapshot,
  storePersistKey,
  switchStorePersistScope,
  type PersistedStoreSnapshot,
} from "@/features/store/lib/store-store-persistence";
import type { CartLine } from "@/stores/cartStore";
import { GVRZE_PERSIST_NAMES, readMigratingValue } from "@/lib/persist-key-migration";
import { useAuthStore } from "@/stores/authStore";

type PersistedStoreState = {
  wishlistItems: WishlistItem[];
  recentlyViewed: string[];
  recentSearches: string[];
};

type StoreState = PersistedStoreState & {
  toggleWishlist: (slug: string) => void;
  removeWishlist: (slug: string) => void;
  replaceWishlist: (slugs: string[]) => void;
  addWishlistFromCartLine: (line: CartLine) => void;
  removeWishlistItem: (id: string) => Promise<void>;
  view: (slug: string) => void;
  rememberSearch: (query: string) => void;
  clearRecentSearches: () => void;
  reset: () => void;
};

const MAX_RECENT_SEARCHES = 8;

function snapshotFromState(state: StoreState): PersistedStoreSnapshot {
  return {
    wishlistItems: state.wishlistItems,
    recentlyViewed: state.recentlyViewed,
    recentSearches: state.recentSearches,
  };
}

function maybeSyncWishlist(userId: string | undefined, slug: string, saved: boolean) {
  if (!userId) return;
  void syncWishlistToggle(userId, slug, saved).catch((error) =>
    console.error("Gstore wishlist sync failed", error),
  );
}

function slugStillInWishlist(items: WishlistItem[], slug: string): boolean {
  return items.some((entry) => entry.slug === slug);
}

const scopedStorage: StateStorage = {
  getItem: () => readMigratingValue(localStorage, storePersistKey(getActiveStorePersistScope())),
  setItem: (_name, value) => {
    localStorage.setItem(storePersistKey(getActiveStorePersistScope()), value);
  },
  removeItem: () => {
    localStorage.removeItem(storePersistKey(getActiveStorePersistScope()));
  },
};

export const useStoreStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...emptyStoreSnapshot,
      toggleWishlist: (slug) => {
        const items = get().wishlistItems;
        const hasSlug = slugStillInWishlist(items, slug);
        if (hasSlug) {
          const next = items.filter((entry) => entry.slug !== slug);
          set({ wishlistItems: next });
          persistActiveStoreSnapshot(snapshotFromState(get()));
          maybeSyncWishlist(useAuthStore.getState().user?.id, slug, false);
          return;
        }

        const product = resolveStoreProduct(slug);
        const entry = product
          ? wishlistItemFromProduct(product)
          : { id: slug, slug, options: {}, quantity: 1 };
        if (items.some((row) => row.id === entry.id)) return;

        set({ wishlistItems: [entry, ...items] });
        persistActiveStoreSnapshot(snapshotFromState(get()));
        maybeSyncWishlist(useAuthStore.getState().user?.id, slug, true);
      },
      removeWishlist: (slug) => {
        if (!slugStillInWishlist(get().wishlistItems, slug)) return;
        set((state) => ({
          wishlistItems: state.wishlistItems.filter((entry) => entry.slug !== slug),
        }));
        persistActiveStoreSnapshot(snapshotFromState(get()));
        maybeSyncWishlist(useAuthStore.getState().user?.id, slug, false);
      },
      replaceWishlist: (slugs) => {
        const current = get().wishlistItems;
        const seen = new Set<string>();
        const next: WishlistItem[] = [];

        for (const slug of slugs) {
          const existing = current.filter((entry) => entry.slug === slug);
          if (existing.length > 0) {
            for (const row of existing) {
              if (seen.has(row.id)) continue;
              next.push(row);
              seen.add(row.id);
            }
          } else {
            const product = resolveStoreProduct(slug);
            if (!product) continue;
            const row = wishlistItemFromProduct(product);
            if (seen.has(row.id)) continue;
            next.push(row);
            seen.add(row.id);
          }
        }

        set({ wishlistItems: next });
        persistActiveStoreSnapshot(snapshotFromState(get()));
      },
      addWishlistFromCartLine: (line) => {
        const entry = wishlistItemFromCartLine(line);
        const items = get().wishlistItems;
        if (items.some((row) => row.id === entry.id)) {
          set({
            wishlistItems: items.map((row) =>
              row.id === entry.id ? { ...entry, quantity: row.quantity } : row,
            ),
          });
        } else {
          set({ wishlistItems: [entry, ...items] });
        }
        persistActiveStoreSnapshot(snapshotFromState(get()));
        maybeSyncWishlist(useAuthStore.getState().user?.id, line.slug, true);
      },
      removeWishlistItem: async (id) => {
        const items = get().wishlistItems;
        const target = items.find((row) => row.id === id);
        if (!target) return;
        const next = items.filter((row) => row.id !== id);
        set({ wishlistItems: next });
        persistActiveStoreSnapshot(snapshotFromState(get()));
        if (slugStillInWishlist(next, target.slug)) return;

        const userId = useAuthStore.getState().user?.id;
        if (!userId) return;

        try {
          await syncWishlistToggle(userId, target.slug, false);
        } catch (error) {
          console.error("Gstore wishlist sync failed", error);
          const current = get().wishlistItems;
          if (!current.some((row) => row.id === target.id)) {
            set({ wishlistItems: [target, ...current] });
            persistActiveStoreSnapshot(snapshotFromState(get()));
          }
          throw error;
        }
      },
      view: (slug) =>
        set((state) => {
          if (state.recentlyViewed[0] === slug) return state;
          return {
            recentlyViewed: [
              slug,
              ...state.recentlyViewed.filter((entry) => entry !== slug),
            ].slice(0, 8),
          };
        }),
      rememberSearch: (query) => {
        const normalized = query.trim().replace(/\s+/g, " ");
        if (!normalized) return;
        set((state) => {
          const next = [
            normalized,
            ...state.recentSearches.filter(
              (entry) => entry.toLowerCase() !== normalized.toLowerCase(),
            ),
          ].slice(0, MAX_RECENT_SEARCHES);
          return { recentSearches: next };
        });
        persistActiveStoreSnapshot(snapshotFromState(get()));
      },
      clearRecentSearches: () => {
        set({ recentSearches: [] });
        persistActiveStoreSnapshot(snapshotFromState(get()));
      },
      reset: () => {
        set(emptyStoreSnapshot);
        persistActiveStoreSnapshot(emptyStoreSnapshot);
      },
    }),
    {
      name: GVRZE_PERSIST_NAMES.storeScoped,
      version: 4,
      migrate: (persisted, version) => {
        const state = persisted as PersistedStoreState & { wishlist?: string[] };
        if (version >= 4 && Array.isArray(state.wishlistItems)) {
          return state as unknown as StoreState;
        }
        const legacySlugs = Array.isArray(state.wishlist) ? state.wishlist : [];
        const wishlistItems: WishlistItem[] = [];
        const seen = new Set<string>();
        for (const slug of legacySlugs) {
          const product = resolveStoreProduct(slug);
          if (!product) continue;
          const opts = defaultOptions(product);
          const id = cartLineIdForProduct(product, opts);
          if (seen.has(id)) continue;
          wishlistItems.push({ id, slug: product.slug, options: opts, quantity: 1 });
          seen.add(id);
        }
        return {
          ...state,
          wishlistItems,
          recentlyViewed: state.recentlyViewed ?? [],
          recentSearches: state.recentSearches ?? [],
        } as unknown as StoreState;
      },
      storage: createJSONStorage(() => scopedStorage),
      partialize: (state) => ({
        wishlistItems: state.wishlistItems,
        recentlyViewed: state.recentlyViewed,
        recentSearches: state.recentSearches,
      }),
    },
  ),
);

/** Switch persisted scope and load that user's local store snapshot. */
export function activateStorePersistScope(nextScope: string) {
  const current = snapshotFromState(useStoreStore.getState());
  switchStorePersistScope(nextScope, current);

  let loaded = loadStoreSnapshotForActiveScope();
  if (
    nextScope === "anon" &&
    loaded.wishlistItems.length === 0 &&
    loaded.recentlyViewed.length === 0 &&
    loaded.recentSearches.length === 0
  ) {
    const legacy = readLegacyStoreSnapshot();
    if (legacy) loaded = legacy;
  }

  useStoreStore.setState({
    wishlistItems: loaded.wishlistItems,
    recentlyViewed: loaded.recentlyViewed,
    recentSearches: loaded.recentSearches,
  });
  persistActiveStoreSnapshot(loaded);
}

export const selectWishlistItems = (s: StoreState) => s.wishlistItems;
export const selectWishlistCount = (s: StoreState) => s.wishlistItems.length;
/** Unique product slugs saved (heart toggle checks any variant of a slug). */
export const selectWishlist = (s: StoreState) => {
  const slugs: string[] = [];
  for (const entry of s.wishlistItems) {
    if (!slugs.includes(entry.slug)) slugs.push(entry.slug);
  }
  return slugs;
};
export const selectRecentlyViewed = (s: StoreState) => s.recentlyViewed;
export const selectRecentSearches = (s: StoreState) => s.recentSearches;

/** Hydrate from scoped storage immediately; lift legacy single-key data once. */
function bootstrapLegacyStoreSnapshot() {
  if (typeof window === "undefined") return;

  const current = loadStoreSnapshotForActiveScope();
  if (
    current.wishlistItems.length > 0 ||
    current.recentlyViewed.length > 0 ||
    current.recentSearches.length > 0
  ) {
    useStoreStore.setState({
      wishlistItems: current.wishlistItems,
      recentlyViewed: current.recentlyViewed,
      recentSearches: current.recentSearches,
    });
    return;
  }

  const legacy = readLegacyStoreSnapshot();
  if (
    !legacy ||
    (legacy.wishlistItems.length === 0 &&
      legacy.recentlyViewed.length === 0 &&
      legacy.recentSearches.length === 0)
  ) {
    return;
  }

  persistActiveStoreSnapshot(legacy);
  useStoreStore.setState({
    wishlistItems: legacy.wishlistItems,
    recentlyViewed: legacy.recentlyViewed,
    recentSearches: legacy.recentSearches,
  });
}

bootstrapLegacyStoreSnapshot();