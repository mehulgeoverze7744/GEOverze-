import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";

import { GvrzeProDiscountBadge } from "./GvrzeProDiscountBadge";
import { StorefrontLaunchOfferPrice } from "./StorefrontLaunchOfferPrice";
import { SF_UI_FONT } from "./storefront-ui";

type StorefrontProductPriceRowProps = {
  priceLabel: string;
  className?: string;
  priceClassName?: string;
  /** Launch-offer INR row (overrides plain priceLabel for signature tees). */
  sellingMinor?: number | null;
  mrpMinor?: number | null;
  /** Hide the Pro perk badge (e.g. coming-soon placeholders without pricing). */
  showProBadge?: boolean;
  /** Hybrid tee PDP — compact secure-checkout trust label beside INR / credits. */
  showSecureCheckout?: boolean;
};

/** PDP price line — primary price typography with compact Pro discount badge. */
export function StorefrontProductPriceRow({
  priceLabel,
  className,
  priceClassName,
  sellingMinor = null,
  mrpMinor = null,
  showProBadge = true,
  showSecureCheckout = false,
}: StorefrontProductPriceRowProps) {
  const showLaunchRow = sellingMinor !== null && sellingMinor > 0;

  return (
    <div
      className={cn(
        "mt-3 flex min-w-0 max-w-full flex-wrap items-center gap-x-2.5 gap-y-1.5",
        className,
      )}
    >
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-2.5">
        {showLaunchRow ? (
          <StorefrontLaunchOfferPrice
            sellingMinor={sellingMinor}
            mrpMinor={mrpMinor}
            variant="pdp"
            className={priceClassName}
          />
        ) : (
          <p
            className={cn(
              "min-w-0 shrink-0 text-[20px] font-bold leading-tight text-black sm:text-[22px]",
              priceClassName,
            )}
          >
            {priceLabel}
          </p>
        )}
        {showSecureCheckout ? (
          <>
            <span
              aria-hidden
              className="shrink-0 select-none text-[13px] font-light leading-none text-black/25 sm:text-[15px]"
            >
              |
            </span>
            <span
              className={cn(
                "inline-flex min-w-0 max-w-full shrink items-center gap-1 text-[10px] font-semibold uppercase leading-none tracking-[0.14em] text-[#333] sm:gap-1.5 sm:text-[11px]",
                SF_UI_FONT,
              )}
            >
              <Lock className="h-3 w-3 shrink-0 stroke-[2] text-[#444] sm:h-3.5 sm:w-3.5" aria-hidden />
              <span className="whitespace-nowrap">SECURE CHECKOUT</span>
            </span>
          </>
        ) : null}
      </div>
      {showProBadge ? <GvrzeProDiscountBadge /> : null}
    </div>
  );
}