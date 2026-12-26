import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { WishlistItemCard } from "@/features/store/components/WishlistItemCard";
import { isRetiredProductSlug } from "@/features/store/data/catalogAvailability";
import { type Product } from "@/features/store/data/products";
import { useStoreCatalogue } from "@/features/store/hooks/useStoreCatalogue";
import { catalogueProductBySlug } from "@/features/store/lib/mergeCatalogue";
import { resolveStoreProduct } from "@/features/store/lib/resolveStoreProduct";
import { useStoreActions } from "@/features/store/lib/useStoreActions";
import { useStoreStore } from "@/stores/storeStore";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import { StorefrontNav } from "../storefront/StorefrontNav";

function useStorePersistHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (useStoreStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    return useStoreStore.persist.onFinishHydration(() => setHydrated(true));
  }, []);
  return hydrated;
}

/**
 * Existing /gstore/wishlist route — Figma 131:188 restyle.
 * Data still comes from user_store_wishlist + scoped local wishlist.
 */
export function GstoreWishlistScreen() {
  const { wishlistItems, checkoutWishlistItem, removeFromWishlist } = useStoreActions();
  const { products: catalogueProducts } = useStoreCatalogue();
  const persistReady = useStorePersistHydrated();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const rows = wishlistItems
    .map((entry) => {
      const product =
        catalogueProductBySlug(catalogueProducts, entry.slug) ?? resolveStoreProduct(entry.slug);
      if (!product || isRetiredProductSlug(product.slug)) return null;
      return { entry, product };
    })
    .filter((row): row is { entry: (typeof wishlistItems)[number]; product: Product } =>
      Boolean(row),
    );

  const ready = persistReady || rows.length > 0;
  const count = ready ? rows.length : null;

  const onRemove = async (itemId: string) => {
    if (removingId) return;
    setRemovingId(itemId);
    try {
      await removeFromWishlist(itemId);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div id="gvrze-storefront" className="gvrze-gstore-account gvrze-gstore-wishlist">
      <StorefrontNav variant="solid" chrome="account" />
      <main className="gstore-account-main">
        <div className="gstore-wishlist-panel">
          <h1 className="gstore-wishlist-title">
            Wishlist{count === null ? "" : ` (${count})`}
          </h1>

          {!ready ? (
            <p className="gstore-wishlist-empty">Loading wishlist…</p>
          ) : rows.length === 0 ? (
            <p className="gstore-wishlist-empty">Your wishlist is empty.</p>
          ) : (
            <div className="gstore-wishlist-list">
              {rows.map(({ entry, product }) => (
                <WishlistItemCard
                  key={entry.id}
                  item={entry}
                  product={product}
                  onCheckout={checkoutWishlistItem}
                  onRemove={onRemove}
                  removing={removingId === entry.id}
                />
              ))}
            </div>
          )}

          <Link to="/gstore/browse" className="gstore-wishlist-continue">
            CONTINUE SHOPPING
          </Link>
        </div>
      </main>
    </div>
  );
}
