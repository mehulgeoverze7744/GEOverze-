import { cn } from "@/lib/utils";

import { discountPercent } from "../lib/format";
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
  /** Hide badge/savings on compact checkout rows (line still shows MRP + selling). */
  compact?: boolean;
};

/** Strikethrough MRP, launch INR, optional savings — Bloom omits fake discount when MRP matches. */
export function StorefrontLaunchOfferPrice({
  sellingMinor,
  mrpMinor,
  variant = "pdp",
  className,
  inrOnly = false,
  compact = false,
}: StorefrontLaunchOfferPriceProps) {
  const hasOffer = mrpMinor !== null && mrpMinor > sellingMinor;
  const off = hasOffer ? discountPercent(sellingMinor, mrpMinor) : null;
  const savingsMinor = hasOffer && mrpMinor !== null ? mrpMinor - sellingMinor : null;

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

  if (!hasOffer) {
    return <p className={cn(priceClass, className)}>{formatInrPaise(sellingMinor)}</p>;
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
          {off !== null ? (
            <span
              className={cn(
                "text-[10px] font-semibold uppercase tracking-[0.08em] text-[#2d6a4f] sm:text-[11px]",
                SF_UI_FONT,
              )}
            >
              {off}% OFF
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="flex min-w-0 max-w-full flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <p className={priceClass}>{formatInrPaise(sellingMinor)}</p>
        <p className={mrpClass}>{formatInrPaise(mrpMinor!)}</p>
      </div>
      {!compact && savingsMinor !== null && savingsMinor > 0 ? (
        <p className={cn("text-[10px] font-medium text-[#555] sm:text-[11px]", SF_UI_FONT)}>
          Save {formatInrPaise(savingsMinor)}
          {off !== null ? ` (approximately ${off}% OFF)` : ""}
        </p>
      ) : null}
    </div>
  );
}