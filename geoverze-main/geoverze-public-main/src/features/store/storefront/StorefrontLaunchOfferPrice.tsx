import { cn } from "@/lib/utils";

import { formatInrPaise } from "../lib/gstoreProductPrices";

import { SF_UI_FONT } from "./storefront-ui";

export const GSTORE_LAUNCH_OFFER_BADGE_LABEL = "LAUNCH OFFER";

type StorefrontLaunchOfferPriceProps = {
  sellingMinor: number;
  /** Original GST-inclusive MRP in paise, when greater than the launch price. */
  mrpMinor: number | null;
  variant?: "pdp" | "card" | "related" | "checkout";
  className?: string;
  /** INR-only line without credits (cards that stack credits separately). */
  inrOnly?: boolean;
  /** Hide badge on compact checkout rows (line still shows MRP + selling). */
  compact?: boolean;
  /** Hybrid checkout — credits on the same row as INR (category cards). */
  hybridCredits?: number | null;
};

/** Strikethrough MRP, launch INR, and LAUNCH OFFER badge — Bloom omits fake discount when MRP matches. */
export function StorefrontLaunchOfferPrice({
  sellingMinor,
  mrpMinor,
  variant = "pdp",
  className,
  inrOnly: _inrOnly = false,
  compact = false,
  hybridCredits = null,
}: StorefrontLaunchOfferPriceProps) {
  const hasOffer = mrpMinor !== null && mrpMinor > sellingMinor;
  const showHybridCredits = hybridCredits != null && hybridCredits > 0 && !compact;

  const priceClass =
    variant === "pdp"
      ? "text-[20px] font-bold leading-tight text-black sm:text-[22px]"
      : variant === "checkout"
        ? "text-[13px] font-semibold text-[#111827]"
      : variant === "related"
        ? "text-[13px] font-semibold leading-snug text-[#111] sm:text-[14px]"
        : "text-[12px] font-semibold leading-snug text-[#111] sm:text-[13px]";

  const mrpClass =
    variant === "pdp"
      ? "text-[15px] font-medium text-black/45 line-through sm:text-[16px]"
      : variant === "checkout"
        ? "text-[11px] font-medium text-[#9CA3AF] line-through"
        : "text-[11px] font-medium text-black/40 line-through sm:text-[12px]";

  const creditsSuffix =
    showHybridCredits ? (
      <>
        <span
          className={cn(
            "shrink-0 text-[9px] font-medium lowercase text-black/40 sm:text-[10px]",
            SF_UI_FONT,
          )}
          aria-hidden
        >
          or
        </span>
        <span
          className={cn(
            "shrink-0 text-[10px] font-semibold text-[#444] sm:text-[11px]",
            SF_UI_FONT,
          )}
        >
          {hybridCredits} credits
        </span>
      </>
    ) : null;

  if (!hasOffer) {
    return (
      <p
        className={cn(
          "flex min-w-0 max-w-full flex-nowrap items-center gap-x-1.5 overflow-hidden text-ellipsis",
          priceClass,
          className,
        )}
      >
        <span className="shrink-0">{formatInrPaise(sellingMinor)}</span>
        {creditsSuffix}
      </p>
    );
  }

  return (
    <div className={cn("flex min-w-0 max-w-full flex-col gap-1", className)}>
      {!compact ? (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full bg-[#111] px-2 py-[3px] text-[9px] font-bold uppercase tracking-[0.14em] text-white sm:text-[10px]",
              SF_UI_FONT,
            )}
          >
            {GSTORE_LAUNCH_OFFER_BADGE_LABEL}
          </span>
        </div>
      ) : null}
      <div
        className={cn(
          "flex min-w-0 max-w-full flex-nowrap items-baseline gap-x-1.5 overflow-hidden",
          variant === "card" && "sm:gap-x-2",
        )}
      >
        <p className={cn(priceClass, "shrink-0")}>{formatInrPaise(sellingMinor)}</p>
        <p className={cn(mrpClass, "shrink-0")}>{formatInrPaise(mrpMinor!)}</p>
        {creditsSuffix}
      </div>
    </div>
  );
}