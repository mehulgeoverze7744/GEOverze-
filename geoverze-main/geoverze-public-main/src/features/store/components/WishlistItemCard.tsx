import { Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";

import type { WishlistItem } from "@/features/store/lib/wishlist";
import { formatWishlistItemTitle } from "@/features/store/lib/wishlist";

import { productImageForSlug } from "../data/productImages";
import type { Product } from "../data/products";
import { money } from "../lib/format";
import { getProductPrice } from "../lib/gstoreProductPrices";

type WishlistItemCardProps = {
  item: WishlistItem;
  product: Product;
  onCheckout: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  removing?: boolean;
};

function sellingPriceLabel(product: Product): string | null {
  const priced = getProductPrice(product.slug);
  const sellingMinor = priced?.priceMinor ?? product.price;
  if (sellingMinor !== null && sellingMinor > 0) return money(sellingMinor);
  if (product.credits !== null) return `${product.credits} credits`;
  return null;
}

export function WishlistItemCard({
  item,
  product,
  onCheckout,
  onRemove,
  removing = false,
}: WishlistItemCardProps) {
  const image = productImageForSlug(product.slug);
  const title = formatWishlistItemTitle(product.name, item.options);
  const price = sellingPriceLabel(product);

  return (
    <article className="gstore-wishlist-card">
      <Link
        to="/gstore/product/$slug"
        params={{ slug: product.slug }}
        className="gstore-wishlist-card-media"
      >
        {image ? (
          <img src={image.src} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="gstore-wishlist-card-media-fallback" aria-hidden />
        )}
        <span className="sr-only">{product.name}</span>
      </Link>

      <div className="gstore-wishlist-card-body">
        <Link to="/gstore/product/$slug" params={{ slug: product.slug }} className="gstore-wishlist-card-title">
          {title}
        </Link>
        {price ? <p className="gstore-wishlist-card-price">{price}</p> : null}

        <div className="gstore-wishlist-card-actions">
          <button
            type="button"
            className="gstore-wishlist-remove"
            onClick={() => onRemove(item.id)}
            disabled={removing}
            aria-label={`Remove ${product.name} from wishlist`}
          >
            <Trash2 className="gstore-wishlist-remove-icon" strokeWidth={1.6} aria-hidden />
            REMOVE
          </button>
          <button
            type="button"
            className="gstore-wishlist-checkout"
            onClick={() => onCheckout(item.id)}
            disabled={removing}
          >
            CHECK OUT
          </button>
        </div>
      </div>
    </article>
  );
}
