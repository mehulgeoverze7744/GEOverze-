import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

import { SF_UI_FONT } from "./storefront-ui";

export const GVRZE_PRO_DISCOUNT_BADGE_LABEL = "✦ 10% off · Pro plan";

export const GVRZE_PRO_PRICING_PATH = "/pricing" as const;

const GVRZE_PRO_BADGE_ACCESSIBLE_LABEL =
  "GVRZE Pro plan — 10% off Gstore purchases. View pricing and membership plans.";

/** Pro benefit pill — links to the GVRZE Pricing page. Checkout pricing logic unchanged. */
export function GvrzeProDiscountBadge({ className }: { className?: string }) {
  return (
    <Link
      to={GVRZE_PRO_PRICING_PATH}
      aria-label={GVRZE_PRO_BADGE_ACCESSIBLE_LABEL}
      title="View GVRZE Pro membership and 10% off Gstore purchases"
      className={cn(
        "inline-flex max-w-full shrink-0 cursor-pointer items-center rounded-full bg-black px-2.5 py-[5px] text-[10px] font-semibold leading-none tracking-[0.01em] text-white no-underline",
        "transition-[transform,box-shadow,background-color] duration-150",
        "hover:bg-neutral-900 hover:shadow-[0_4px_14px_rgb(0_0_0/0.18)]",
        "active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5f5f5]",
        "sm:px-3 sm:py-1.5 sm:text-[11px]",
        SF_UI_FONT,
        className,
      )}
    >
      {GVRZE_PRO_DISCOUNT_BADGE_LABEL}
    </Link>
  );
}