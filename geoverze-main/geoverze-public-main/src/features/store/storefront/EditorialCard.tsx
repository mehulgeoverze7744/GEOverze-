import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

import { ComingSoonImageOverlay } from "./ComingSoonImageOverlay";
import { SpecialColourBadge } from "./SpecialColourBadge";
import {
  gstoreShowsLaunchOfferBadge,
  StorefrontLaunchOfferBadge,
  StorefrontLaunchOfferPrice,
} from "./StorefrontLaunchOfferPrice";
import { GstoreWishlistBookmark } from "./GstoreWishlistBookmark";
import { StorefrontCardPrice } from "./storefront-ui";

/**
 * Unified shape for an item displayed in the editorial category grid.
 * Both `GeostoreMerchProduct` and `Product` types are adapted to this before rendering.
 */
export type EditorialItem = {
  id: string;
  /** Used for `/gstore/product/$slug` navigation. */
  slug: string;
  name: string;
  /** Pre-formatted price string e.g. "$37" or "300 credits". */
  priceLabel: string;
  /** Sticker collections — stack ₹ / OR / Credits on product cards. */
  dualStickerPrice?: boolean;
  /** Resolved image `src` (imported asset URL or public path). Empty string → no image. */
  image: string;
  alt: string;
  /** Lookbook-only tiles keep Coming Soon treatment. */
  comingSoon?: boolean;
  /** Hoodie lookbook tiles stay unlinked; accessory lookbook tiles stay previewable. */
  previewDisabled?: boolean;
  /** Letterbox the photo instead of cropping — used for sticker sheets. */
  imageContain?: boolean;
  /** Optional focal point for catalogue `object-cover` crops (e.g. model back shots). */
  imageObjectPosition?: string;
  /** Exclusive colourway badge on the image (BLOOM). */
  specialColour?: boolean;
  /** Launch-offer MRP / selling pair for signature tees. */
  launchOffer?: {
    sellingMinor: number;
    mrpMinor: number | null;
  } | null;
  /** Credits for hybrid stacked card pricing below launch INR. */
  hybridCredits?: number | null;
};

interface EditorialCardProps {
  item: EditorialItem;
  /** Called when the user taps the "+" icon (add-to-cart action). */
  onAdd?: () => void;
  className?: string;
}

/**
 * Equal-size catalogue tile — 4:5 image plate, then a solid content bar.
 * A single `<Link>` covers the whole card; the "+" button sits above it and
 * prevents navigation via `stopPropagation`.
 */
export function EditorialCard({ item, onAdd, className }: EditorialCardProps) {
  const showLaunchTitleBadge =
    Boolean(item.launchOffer) &&
    !item.comingSoon &&
    gstoreShowsLaunchOfferBadge(item.launchOffer!.mrpMinor, item.launchOffer!.sellingMinor);

  return (
    <article
      className={cn(
        "gvrze-editorial-card group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[11px] bg-[#ffffff]",
        className,
      )}
      data-coming-soon={item.comingSoon ? "true" : undefined}
    >
      <div
        className={cn(
          "gvrze-editorial-card__media relative w-full overflow-hidden",
          item.imageContain ? "bg-white" : "bg-[#d8d8d8]",
        )}
      >
        {item.image ? (
          <img
            src={item.image}
            alt={item.alt}
            loading="lazy"
            decoding="async"
            style={
              !item.imageContain && item.imageObjectPosition
                ? { objectPosition: item.imageObjectPosition }
                : undefined
            }
            className={cn(
              "absolute inset-0 h-full w-full",
              item.imageContain ? "object-contain object-center p-2 sm:p-3" : "object-cover",
              item.comingSoon
                ? "scale-[1.14] blur-[12px]"
                : !item.imageContain &&
                    "transition-transform duration-500 ease-out group-hover:scale-[1.04]",
            )}
          />
        ) : (
          <div className="absolute inset-0 bg-[#d8d8d8]" />
        )}
        {item.comingSoon ? <ComingSoonImageOverlay /> : null}
        {item.specialColour ? <SpecialColourBadge className="z-[4]" /> : null}
        <GstoreWishlistBookmark slug={item.slug} productName={item.name} />
      </div>

      {item.comingSoon && item.previewDisabled ? null : (
        <Link
          to="/gstore/product/$slug"
          params={{ slug: item.slug }}
          className="absolute inset-0 z-[2] rounded-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]/40 focus-visible:ring-offset-1"
          aria-label={`${item.name} — ${item.priceLabel}`}
        />
      )}

      <div className="relative z-[3] flex h-[4.75rem] shrink-0 items-center justify-between gap-1.5 bg-[#ffffff] px-2.5 py-2 sm:h-[4.25rem] sm:gap-3 sm:px-4 sm:py-3">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden sm:gap-2">
            <p className="min-w-0 truncate text-[12px] font-semibold leading-tight text-[#111111] sm:text-[13px]">
              {item.name}
            </p>
            {showLaunchTitleBadge ? <StorefrontLaunchOfferBadge /> : null}
          </div>
          {item.launchOffer && !item.comingSoon ? (
            <div className="mt-0.5 min-w-0">
              <StorefrontLaunchOfferPrice
                variant="card"
                sellingMinor={item.launchOffer.sellingMinor}
                mrpMinor={item.launchOffer.mrpMinor}
                hybridCredits={item.hybridCredits}
                hideLaunchBadge
              />
            </div>
          ) : (
            <StorefrontCardPrice
              className={item.dualStickerPrice ? "whitespace-pre-line leading-snug" : undefined}
            >
              {item.priceLabel}
            </StorefrontCardPrice>
          )}
        </div>

        {onAdd && !item.comingSoon ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onAdd();
            }}
            aria-label={`Add ${item.name} to cart`}
            className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#d8dee6] bg-[#ffffff] text-[#111111] transition-colors duration-200 hover:bg-[#f4f6f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]/40 sm:h-9 sm:w-9"
          >
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
