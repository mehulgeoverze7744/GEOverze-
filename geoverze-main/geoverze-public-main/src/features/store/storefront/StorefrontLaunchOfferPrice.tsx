import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { formatInrPaise } from "../lib/gstoreProductPrices";

import { SF_UI_FONT } from "./storefront-ui";

export const GSTORE_LAUNCH_OFFER_BADGE_LABEL = "LAUNCH OFFER";

export function gstoreShowsLaunchOfferBadge(
  mrpMinor: number | null | undefined,
  sellingMinor: number | null | undefined,
): boolean {
  return (
    mrpMinor != null &&
    sellingMinor != null &&
    mrpMinor > sellingMinor
  );
}

/** Premium gold pill — inline beside product titles on cards and PDPs. */
export function StorefrontLaunchOfferBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[#B18C45] bg-[#C6A15B] px-1.5 py-[2px] text-[7px] font-bold uppercase tracking-[0.1em] text-[#171717] sm:px-2 sm:py-[3px] sm:text-[8px] sm:tracking-[0.12em]",
        SF_UI_FONT,
        className,
      )}
    >
      {GSTORE_LAUNCH_OFFER_BADGE_LABEL}
    </span>
  );
}

type StorefrontProductTitleRowProps = {
  name: ReactNode;
  sellingMinor?: number | null;
  mrpMinor?: number | null;
  className?: string;
  titleClassName?: string;
};

/** PDP / collection card title with optional launch badge on the same row. */
export function StorefrontProductTitleRow({
  name,
  sellingMinor = null,
  mrpMinor = null,
  className,
  titleClassName,
}: StorefrontProductTitleRowProps) {
  const showBadge = gstoreShowsLaunchOfferBadge(mrpMinor, sellingMinor);

  return (
    <div
      className={cn(
        "flex min-w-0 max-w-full flex-nowrap items-center gap-1.5 overflow-hidden sm:gap-2",
        className,
      )}
    >
      <h1
        className={cn(
          "min-w-0 truncate text-[18px] font-semibold leading-tight text-black sm:text-[20px] sm:leading-tight lg:text-[22px]",
          titleClassName,
        )}
      >
        {name}
      </h1>
      {showBadge ? (
        <StorefrontLaunchOfferBadge className="px-1.5 py-[2px] text-[7px] sm:px-2 sm:py-[3px] sm:text-[8px]" />
      ) : null}
    </div>
  );
}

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
  /** Category cards render the badge beside the product title. */
  hideLaunchBadge?: boolean;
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
  hideLaunchBadge = false,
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
      {!compact && !hideLaunchBadge && variant !== "pdp" ? (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1">
          <StorefrontLaunchOfferBadge className="px-2 py-[3px] text-[9px] tracking-[0.14em] sm:text-[10px]" />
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