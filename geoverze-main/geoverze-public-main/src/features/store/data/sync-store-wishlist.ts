import type { User } from "@supabase/supabase-js";

import { useAuthStore } from "@/stores/authStore";
import { useStoreStore } from "@/stores/storeStore";

import { isMissingUserStoreWishlistTableError } from "./user-store-wishlist-errors";
import { deleteWishlistItem, fetchServerWishlist, insertWishlistItem } from "./user-store-wishlist";

/** Union local + server slugs, preserving server order then local-only additions. */
export function mergeWishlist(local: string[], server: string[]): string[] {
  const merged = [...server];
  for (const slug of local) {
    if (!merged.includes(slug)) merged.unshift(slug);
  }
  return merged;
}

let lastHydratedUserId: string | null = null;
let wishlistServerUnavailable = false;

/** True when Supabase wishlist table is missing or unreachable — local wishlist still works. */
export function isStoreWishlistServerAvailable() {
  return !wishlistServerUnavailable;
}

function markWishlistServerUnavailable(error: unknown) {
  if (!isMissingUserStoreWishlistTableError(error)) return false;
  wishlistServerUnavailable = true;
  console.warn(
    "Gstore wishlist: public.user_store_wishlist is not available. Using local wishlist only until the migration is applied.",
  );
  return true;
}

/** Hydrate store wishlist from Supabase, merging with scoped localStorage. */
export async function hydrateStoreWishlist(user: User) {
  if (lastHydratedUserId === user.id) return;

  if (wishlistServerUnavailable) {
    lastHydratedUserId = user.id;
    return;
  }

  const local = useStoreStore
    .getState()
    .wishlistItems.map((entry) => entry.slug)
    .filter((slug, index, slugs) => slugs.indexOf(slug) === index);

  try {
    const server = await fetchServerWishlist(user.id);
    const merged = mergeWishlist(local, server);

    for (const slug of merged) {
      if (server.includes(slug)) continue;
      try {
        await insertWishlistItem(user.id, slug);
      } catch (error) {
        if (markWishlistServerUnavailable(error)) break;
        console.error(`Failed to push wishlist item "${slug}"`, error);
      }
    }

    if (authUserStill(user.id) && !wishlistServerUnavailable) {
      useStoreStore.getState().replaceWishlist(merged);
    }
  } catch (error) {
    markWishlistServerUnavailable(error);
    console.error("Failed to hydrate Gstore wishlist", error);
  } finally {
    if (authUserStill(user.id)) {
      lastHydratedUserId = user.id;
    }
  }
}

function authUserStill(userId: string) {
  return useAuthStore.getState().user?.id === userId;
}

export function resetStoreWishlistHydration() {
  lastHydratedUserId = null;
}

/** Sync a wishlist toggle to Supabase when authenticated. */
export async function syncWishlistToggle(userId: string, slug: string, saved: boolean) {
  if (wishlistServerUnavailable) return;
  try {
    if (saved) await insertWishlistItem(userId, slug);
    else await deleteWishlistItem(userId, slug);
  } catch (error) {
    if (markWishlistServerUnavailable(error)) return;
    throw error;
  }
}