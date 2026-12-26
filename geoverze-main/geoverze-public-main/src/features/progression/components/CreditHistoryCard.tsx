import { CheckCircle2, MinusCircle, Scale } from "lucide-react";

import { ExplorerAvatar } from "@/features/auth/components/ExplorerAvatar";
import { cn } from "@/lib/utils";

import type { CreditLedgerDisplayEntry } from "../data/credits";

/** One credit ledger row — earn, spend, or adjustment. */
export function CreditHistoryCard({ entry }: { entry: CreditLedgerDisplayEntry }) {
  const isSpent = entry.direction === "spent";
  const isAdjustment = entry.statusLabel === "Adjustment";

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-bronze/12 bg-[oklch(0.185_0.008_62)] p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
      <div className="flex min-w-0 items-start gap-3 sm:flex-1 sm:items-center">
        <ExplorerAvatar avatarId={entry.avatarId} size="md" alt="" bordered className="shrink-0" />

        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold leading-snug text-foreground">
            {entry.headline}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] text-foreground/50">
            <span className="shrink-0">{entry.dateLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{entry.timeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="min-w-0 break-words">{entry.detail}</span>
          </p>
        </div>
      </div>

      <div className="flex w-full min-w-0 items-center justify-between gap-3 border-t border-bronze/10 pt-3 sm:w-auto sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
        <div className="min-w-0 text-left sm:text-right">
          <span
            className={cn(
              "inline-flex max-w-full flex-wrap justify-start rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.08em] sm:justify-end sm:tracking-[0.1em]",
              isSpent
                ? "border-foreground/20 bg-foreground/5 text-foreground/75"
                : "border-bronze/45 bg-bronze/15 text-bronze-glow",
            )}
          >
            {isSpent ? "−" : "+"}
            {entry.amount} {entry.amount === 1 ? "Credit" : "Credits"}
          </span>
          <p className="mt-1 text-[0.62rem] font-medium uppercase tracking-[0.12em] text-foreground/45">
            {entry.statusLabel}
          </p>
        </div>
        {isAdjustment ? (
          <Scale
            className="h-4 w-4 shrink-0 text-foreground/50"
            strokeWidth={2}
            aria-label="Adjustment"
          />
        ) : isSpent ? (
          <MinusCircle
            className="h-4 w-4 shrink-0 text-foreground/50"
            strokeWidth={2}
            aria-label="Spent"
          />
        ) : (
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[oklch(0.78_0.13_150)]"
            strokeWidth={2}
            aria-label="Earned"
          />
        )}
      </div>
    </li>
  );
}
