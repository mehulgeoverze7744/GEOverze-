import { Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { WishlistItem } from "@/features/store/lib/wishlist";

import { productImageForSlug } from "../data/productImages";
import type { Product } from "../data/products";
import {
  getProductPrice,
  gstoreTeeCompareAtMinorForSlug,
  resolveGstoreCreditPrice,
} from "../lib/gstoreProductPrices";
import {
  gstoreShowsLaunchOfferBadge,
  StorefrontLaunchOfferBadge,
  StorefrontLaunchOfferPrice,
} from "../storefront/StorefrontLaunchOfferPrice";
import { StorefrontCardPrice } from "../storefront/storefront-ui";
import { SF_STORE_CTA_BUTTON, SF_UI_FONT } from "../storefront/storefront-ui";
import { formatWishlistOptionSummary } from "../lib/wishlist";
import { dualPriceLabelForProduct } from "../lib/gstoreDualPricing";
import { money } from "../lib/format";

type WishlistItemCardProps = {
  item: WishlistItem;
  product: Product;
  onMoveToBag: (itemId: string) => void;
  onRemove: (itemId: string) => void;
};

export function WishlistItemCard({ item, product, onMoveToBag, onRemove }: WishlistItemCardProps) {
  const image = productImageForSlug(product.slug);
  const optionSummary = formatWishlistOptionSummary(item.options);
  const priced = getProductPrice(product.slug);
  const sellingMinor = priced?.priceMinor ?? product.price;
  const mrpMinor = gstoreTeeCompareAtMinorForSlug(product.slug) ?? product.compareAt;
  const hybridCredits = resolveGstoreCreditPrice(product.slug);
  const launchOffer =
    sellingMinor !== null &&
    sellingMinor > 0 &&
    mrpMinor !== null &&
    mrpMinor > sellingMinor
      ? { sellingMinor, mrpMinor }
      : null;
  const showLaunchBadge =
    launchOffer !== null && gstoreShowsLaunchOfferBadge(launchOffer.mrpMinor, launchOffer.sellingMinor);
  const dualLabel = dualPriceLabelForProduct(product);

  return (
    <article
      className={cn(
        "flex h-full min-w-0 flex-col overflow-hidden rounded-[11px] border border-[#e5e7eb] bg-white shadow-[0_14px_32px_-22px_rgb(17_17_17_/_0.12)]",
        SF_UI_FONT,
      )}
    >
      <WishlistCardMedia productSlug={product.slug} image={image} name={product.name} />

      <div className="flex flex-1 flex-col px-3 pb-4 pt-3 sm:px-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <Link
                to="/gstore/product/$slug"
                params={{ slug: product.slug }}
                className="truncate text-[13px] font-semibold text-[#111111] hover:underline"
              >
                {product.name}
              </Link>
              {showLaunchBadge ? <StorefrontLaunchOfferBadge /> : null}
            </div>
            {optionSummary ? (
              <p className="mt-1 text-[11px] leading-snug text-[#6b7280]">{optionSummary}</p>
            ) : null}
            <div className="mt-2 min-w-0">
              {launchOffer ? (
                <StorefrontLaunchOfferPrice
                  variant="card"
                  sellingMinor={launchOffer.sellingMinor}
                  mrpMinor={launchOffer.mrpMinor}
                  hybridCredits={hybridCredits}
                  hideLaunchBadge
                />
              ) : dualLabel ? (
                <StorefrontCardPrice className="whitespace-pre-line leading-snug">
                  {dualLabel.replace(" OR ", "\nOR\n")}
                </StorefrontCardPrice>
              ) : product.price !== null ? (
                <StorefrontCardPrice>{money(product.price)}</StorefrontCardPrice>
              ) : product.credits !== null ? (
                <StorefrontCardPrice>{product.credits} credits</StorefrontCardPrice>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${product.name} from wishlist`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#6b7280] transition-colors hover:border-[#d1d5db] hover:text-[#111827]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onMoveToBag(item.id)}
          className={cn(SF_STORE_CTA_BUTTON, "mt-4 h-10 text-[11px] tracking-[0.12em]")}
        >
          Move to bag
        </button>
      </div>
    </article>
  );
}

function WishlistCardMedia({
  productSlug,
  image,
  name,
}: {
  productSlug: string;
  image: { src: string } | undefined;
  name: string;
}) {
  return (
    <Link
      to="/gstore/product/$slug"
      params={{ slug: productSlug }}
      className="relative block aspect-[4/5] w-full overflow-hidden bg-[#f3f4f6]"
    >
      {image ? (
        <img
          src={image.src}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
        />
      ) : (
        <span className="absolute inset-0 bg-[#e5e7eb]" aria-hidden />
      )}
      <span className="sr-only">{name}</span>
    </Link>
  );
}