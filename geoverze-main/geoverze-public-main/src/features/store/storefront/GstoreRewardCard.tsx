import { Link } from "@tanstack/react-router";
import { Coins } from "lucide-react";

import { cn } from "@/lib/utils";

import { OwnedBadge } from "../components/OwnedBadge";
import { isComingSoonRewardSlug } from "../data/catalogAvailability";
import { categoryLabel } from "../data/taxonomy";
import type { ProductImage } from "../data/productImages";
import { storefrontRewardCardTitle } from "../data/storefrontRewards";
import type { StoreCatalogueProduct } from "../lib/mergeCatalogue";
import { SF_UI_FONT } from "./storefront-ui";

type GstoreRewardCardProps = {
  product: StoreCatalogueProduct;
  image?: ProductImage | undefined;
  owned?: boolean;
  affordable?: boolean;
  className?: string;
};

/** Credit-only reward tile — entire surface links to the reward PDP. */
export function GstoreRewardCard({
  product,
  image,
  owned = false,
  affordable = false,
  className,
}: GstoreRewardCardProps) {
  const credits = product.credits ?? 0;
  const comingSoon = product.comingSoon || isComingSoonRewardSlug(product.slug);
  const cardTitle = storefrontRewardCardTitle(product);
  const claimLabel = owned ? "In your library" : comingSoon ? "COMING SOON" : "Claim";

  return (
    <article
      className={cn(
        "gvrze-reward-card group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[14px] border border-[#e8e8e8] bg-white shadow-[0_12px_28px_-18px_rgb(17_17_17_/_0.22)] transition-[border-color,box-shadow,transform] duration-200",
        "hover:border-[#cfcfcf] hover:shadow-[0_16px_36px_-16px_rgb(17_17_17_/_0.28)]",
        className,
      )}
    >
      <Link
        to="/geostore/product/$slug"
        params={{ slug: product.slug }}
        className="flex min-h-0 flex-1 flex-col text-left no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/30"
        aria-label={`${cardTitle} — ${credits.toLocaleString("en-IN")} credits. ${comingSoon ? "Coming soon. " : ""}View reward details.`}
      >
        <div className="gvrze-reward-card__image-wrap relative aspect-[4/3] w-full overflow-hidden bg-[#e8e8e8]">
          {image ? (
            <img
              src={image.src}
              alt={image.alt}
              loading="lazy"
              decoding="async"
              style={
                image.objectPosition ? { objectPosition: image.objectPosition } : undefined
              }
              className="gvrze-reward-card__image absolute inset-0 block h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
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
              {cardTitle}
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
            {affordable && !owned && !comingSoon ? (
              <p className="mt-1.5 text-[12px] text-[#666]">
                You have enough credits to claim this reward.
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex shrink-0 justify-center sm:mt-7">
            <span
              aria-disabled={comingSoon || owned || undefined}
              className={cn(
                "inline-flex min-h-[44px] w-[min(100%,13.75rem)] items-center justify-center rounded-full border px-6 text-[13px] font-semibold sm:text-sm",
                SF_UI_FONT,
                owned
                  ? "border-[#e5e7eb] bg-[#f5f5f5] text-[#888]"
                  : comingSoon
                    ? "cursor-not-allowed border-black bg-black text-white"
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