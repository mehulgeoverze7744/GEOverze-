import { Lightbulb } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

type EmojiSmartLifelineCardProps = {
  credits: number | null;
  signedIn: boolean;
  revealed: boolean;
  activating: boolean;
  onReveal: () => void;
};

export function EmojiSmartLifelineCard({
  credits,
  signedIn,
  revealed,
  activating,
  onReveal,
}: EmojiSmartLifelineCardProps) {
  const balance = credits ?? 0;
  const canAfford = signedIn && balance >= 1;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-50 text-amber-600"
          aria-hidden
        >
          <Lightbulb className="h-5 w-5" strokeWidth={1.8} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[0.95rem] font-semibold text-[#171717]">Need a little help?</p>
          <p className="mt-1 text-[0.84rem] leading-relaxed text-[#667085]">
            Not sure about the answer? Use your lifeline to reveal four possible answers.
          </p>
          {signedIn ? (
            <p className="mt-2 text-[0.78rem] font-medium text-[#667085]">
              Your Credits: <span className="text-[#171717]">{balance}</span>
            </p>
          ) : (
            <p className="mt-2 text-[0.78rem] text-[#667085]">
              <Link to="/auth/signup" className="font-semibold text-[#2563EB] hover:underline">
                Sign in
              </Link>{" "}
              to use lifelines with your credit balance.
            </p>
          )}
        </div>
      </div>

      <div className="mt-4">
        {revealed ? (
          <div className="flex w-full items-center justify-center rounded-full border border-[#16A34A]/30 bg-[#F0FDF4] px-4 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#16A34A]">
            Options revealed
          </div>
        ) : (
          <button
            type="button"
            disabled={!signedIn || !canAfford || activating}
            onClick={onReveal}
            className={cn(
              "flex w-full items-center justify-center rounded-full border px-4 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.14em] transition-colors",
              canAfford && signedIn
                ? "border-amber-300/70 bg-amber-50 text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                : "cursor-not-allowed border-[#E5E7EB] bg-[#F5F6F7] text-[#94A3B8]",
            )}
          >
            {activating ? "Activating…" : "Reveal options · 1 credit"}
          </button>
        )}
      </div>

      {signedIn && !revealed && !canAfford ? (
        <div className="mt-3 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-2.5 text-[0.8rem] text-[#991B1B]">
          You don&apos;t have enough credits to use this lifeline.{" "}
          <Link to="/pricing" className="font-semibold text-[#2563EB] hover:underline">
            Get credits
          </Link>
        </div>
      ) : null}
    </div>
  );
}