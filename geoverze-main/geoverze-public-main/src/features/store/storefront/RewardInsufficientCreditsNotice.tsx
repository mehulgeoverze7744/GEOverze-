import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

import { SF_UI_FONT } from "./storefront-ui";

type RewardInsufficientCreditsNoticeProps = {
  requiredCredits: number;
  balanceCredits: number;
  className?: string;
};

export function RewardInsufficientCreditsNotice({
  requiredCredits,
  balanceCredits,
  className,
}: RewardInsufficientCreditsNoticeProps) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-[14px] border border-[#e8e8e8] bg-white px-4 py-4 shadow-[0_10px_24px_-18px_rgb(17_17_17_/_0.15)] sm:px-5",
        className,
      )}
    >
      <p className={cn("text-sm font-semibold text-black", SF_UI_FONT)}>Insufficient credits</p>
      <p className="mt-2 text-sm leading-relaxed text-[#555]">
        You need {requiredCredits.toLocaleString("en-IN")} credits to claim this reward, but your
        current balance is only {balanceCredits.toLocaleString("en-IN")} credits.
      </p>
      <Link
        to="/pricing"
        className={cn(
          "mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full border border-black bg-black px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1a1a1a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:ring-offset-2",
          SF_UI_FONT,
        )}
      >
        View pricing & earn credits
      </Link>
    </div>
  );
}