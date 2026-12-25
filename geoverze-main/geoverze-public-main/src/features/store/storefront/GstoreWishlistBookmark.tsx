import { Bookmark } from "lucide-react";

import { cn } from "@/lib/utils";
import { useStoreStore } from "@/stores/storeStore";

import { isSlugInWishlist } from "../lib/wishlist";
import { useStoreActions } from "../lib/useStoreActions";

import "./gstore-wishlist-bookmark.css";

type GstoreWishlistBookmarkProps = {
  slug: string;
  productName?: string;
  /** `card` — product grids; `compact` — search thumbs / cart recs. */
  size?: "card" | "compact";
  className?: string;
};

/**
 * Premium outline bookmark for Gstore product imagery.
 * Stops propagation so parent card links and add-to-cart controls are untouched.
 */
export function GstoreWishlistBookmark({
  slug,
  productName,
  size = "card",
  className,
}: GstoreWishlistBookmarkProps) {
  const saved = useStoreStore((s) => isSlugInWishlist(s.wishlistItems, slug));
  const { wishlistToggle } = useStoreActions();
  const label = productName?.trim() || "Product";

  return (
    <button
      type="button"
      className={cn(
        "gstore-wishlist-bookmark",
        size === "compact" && "gstore-wishlist-bookmark--compact",
        className,
      )}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${label} from wishlist` : `Save ${label} to wishlist`}
      title={saved ? "Remove from wishlist" : "Save to wishlist"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        wishlistToggle(slug);
      }}
    >
      <Bookmark
        className={cn("gstore-wishlist-bookmark__icon", saved && "gstore-wishlist-bookmark__icon--saved")}
        strokeWidth={1.5}
        aria-hidden
      />
    </button>
  );
}