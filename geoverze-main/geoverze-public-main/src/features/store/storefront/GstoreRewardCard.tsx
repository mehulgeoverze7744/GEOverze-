import { Link } from "@tanstack/react-router";
import { Coins, Heart } from "lucide-react";

import { cn } from "@/lib/utils";

import { OwnedBadge } from "../components/OwnedBadge";
import { categoryLabel } from "../data/taxonomy";
import type { ProductImage } from "../data/productImages";
import type { StoreCatalogueProduct } from "../lib/mergeCatalogue";
import { SF_UI_FONT } from "./storefront-ui";

type GstoreRewardCardProps = {
  product: StoreCatalogueProduct;
  image?: ProductImage | undefined;
  owned?: boolean;
  affordable?: boolean;
  saved?: boolean;
  onToggleWishlist?: (slug: string) => void;
  className?: string;
};

/** Credit-only reward tile — entire surface links to the reward PDP; wishlist is isolated. */
export function GstoreRewardCard({
  product,
  image,
  owned = false,
  affordable = false,
  saved = false,
  onToggleWishlist,
  className,
}: GstoreRewardCardProps) {
  const credits = product.credits ?? 0;
  const claimLabel = owned ? "In your library" : "Claim";

  return (
    <article
      className={cn(
        "gvrze-reward-card group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[14px] border border-[#e8e8e8] bg-white shadow-[0_12px_28px_-18px_rgb(17_17_17_/_0.22)] transition-[border-color,box-shadow,transform] duration-200",
        "hover:border-[#cfcfcf] hover:shadow-[0_16px_36px_-16px_rgb(17_17_17_/_0.28)]",
        className,
      )}
    >
      {onToggleWishlist ? (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggleWishlist(product.slug);
          }}
          aria-pressed={saved}
          aria-label={
            saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          className="pointer-events-auto absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#111111] shadow-sm transition-colors hover:bg-[#f5f5f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25 focus-visible:ring-offset-2"
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} strokeWidth={1.6} aria-hidden />
        </button>
      ) : null}

      <Link
        to="/geostore/product/$slug"
        params={{ slug: product.slug }}
        className="flex min-h-0 flex-1 flex-col text-left no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/30"
        aria-label={`${product.name} — ${credits.toLocaleString("en-IN")} credits. View reward details.`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f3f3f3] transition-colors group-hover:bg-[#ececec]">
          {image ? (
            <img
              src={image.src}
              alt={image.alt}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-contain object-center p-3 transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transform-none sm:p-4"
            />
          ) : null}
          {owned ? (
            <div className="pointer-events-none absolute left-3 top-3">
              <OwnedBadge className="border-[#e5e7eb] bg-white text-[#111111] backdrop-blur-none" />
            </div>
          ) : null}
        </div>

        <div className="flex min-h-0 flex-1 flex-col px-4 pb-5 pt-3.5 sm:px-5 sm:pb-6 sm:pt-4">
          <div className="min-h-0 flex-1">
            <p className={cn("text-[11px] font-medium uppercase tracking-[0.16em] text-[#666]", SF_UI_FONT)}>
              {categoryLabel(product.category)}
            </p>
            <h3
              className="mt-1.5 text-[17px] font-semibold leading-snug tracking-tight text-black sm:text-[18px]"
              style={{ fontFamily: "var(--sf-font-body)" }}
            >
              {product.name}
            </h3>
            {product.tagline ? (
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#555] sm:text-sm">
                {product.tagline}
              </p>
            ) : null}
          </div>

          <div className="mt-4 shrink-0">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 shrink-0 text-[#8EB8D4]" strokeWidth={1.75} aria-hidden />
              <p className={cn("text-[15px] font-bold tabular-nums text-black sm:text-base", SF_UI_FONT)}>
                {credits.toLocaleString("en-IN")} credits
              </p>
            </div>
            {affordable && !owned ? (
              <p className="mt-1.5 text-[12px] text-[#666]">
                You have enough credits to claim this reward.
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex shrink-0 justify-center sm:mt-7">
            <span
              className={cn(
                "inline-flex min-h-[44px] w-[min(100%,13.75rem)] items-center justify-center rounded-full border px-6 text-[13px] font-semibold sm:text-sm",
                SF_UI_FONT,
                owned
                  ? "border-[#e5e7eb] bg-[#f5f5f5] text-[#888]"
                  : "border-black bg-black text-white group-hover:bg-[#1a1a1a]",
              )}
            >
              {claimLabel}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}