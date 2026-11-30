import { Link } from "@tanstack/react-router";
import { Coins, Sparkles, X } from "lucide-react";

import { rewardShelfImageForSlug } from "@/features/store/data/productImages";
import { cn } from "@/lib/utils";

export type RewardUnlockPopupPayload = {
  eventId: string;
  rewardSlug: string;
  rewardName: string;
  requiredCredits: number;
  creditBalance: number;
};

type RewardUnlockCongratulationsModalProps = {
  open: boolean;
  payload: RewardUnlockPopupPayload | null;
  onAcknowledge: () => void;
  onContinue: () => void;
};

/** One-shot congratulations surface for REWARD_UNLOCKED database events. */
export function RewardUnlockCongratulationsModal({
  open,
  payload,
  onAcknowledge,
  onContinue,
}: RewardUnlockCongratulationsModalProps) {
  if (!open || !payload) return null;

  const image = rewardShelfImageForSlug(payload.rewardSlug);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 px-4 py-8 backdrop-blur-[2px]"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-unlock-title"
        className={cn(
          "relative w-full max-w-md overflow-hidden rounded-2xl border border-[#e6e6e6] bg-[#fafafa]",
          "shadow-[0_28px_80px_-32px_rgb(15_15_15_/_0.55)]",
          "motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-300",
        )}
      >
        <button
          type="button"
          onClick={onContinue}
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e0e0e0] bg-white text-[#333] transition hover:border-[#cfcfcf]"
          aria-label="Dismiss congratulations"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <div className="border-b border-[#ececec] bg-white px-6 pb-5 pt-7 text-center">
          <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#e8e8e8] bg-[#f5f5f5] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#444]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden />
            Congratulations
          </div>
          <h2 id="reward-unlock-title" className="text-xl font-semibold tracking-tight text-black">
            You&apos;ve unlocked the {payload.rewardName} reward!
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#555]">
            You now have {payload.creditBalance.toLocaleString("en-IN")} credits and are eligible to
            claim this reward.
          </p>
        </div>

        <div className="px-6 py-5">
          <div className="overflow-hidden rounded-xl border border-[#e8e8e8] bg-[#efefef]">
            {image ? (
              <img
                src={image.src}
                alt={image.alt}
                className="aspect-[4/3] w-full object-cover object-center"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center text-sm text-[#666]">
                {payload.rewardName}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#ececec] bg-white px-4 py-3 text-sm text-[#333]">
            <span className="font-medium">Required credits</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-black">
              <Coins className="h-4 w-4 text-[#2563eb]" strokeWidth={1.75} aria-hidden />
              {payload.requiredCredits.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              to="/geostore/product/$slug"
              params={{ slug: payload.rewardSlug }}
              onClick={onAcknowledge}
              className="inline-flex h-11 items-center justify-center rounded-full bg-black text-center text-sm font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#1a1a1a]"
            >
              Claim your reward
            </Link>
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex h-10 items-center justify-center rounded-full border border-[#dcdcdc] bg-white text-sm font-medium text-[#333] transition hover:border-[#bdbdbd]"
            >
              Continue exploring
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}