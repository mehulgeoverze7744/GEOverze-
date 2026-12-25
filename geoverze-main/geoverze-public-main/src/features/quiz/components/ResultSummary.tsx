import { Link } from "@tanstack/react-router";
import { AlertCircle, Home, ListChecks, RotateCcw, Share2 } from "lucide-react";
import { useState } from "react";

import { AnimatedCounter, GeoButton, ProgressRing } from "@/components/shared";
import { MetaChip } from "@/features/play/components/Badges";
import { SessionHero } from "@/features/play/components/SessionHero";
import { thumbnailForQuizSession } from "@/features/play/data/sessionArtwork";
import { cn } from "@/lib/utils";
import type { QuizSet } from "../data/types";
import { formatDuration, type RunSummary } from "../lib/session";
import { Confetti } from "./Confetti";
import { QuizLayout } from "./QuizLayout";

/** Server-confirmed values returned by submit_quiz_attempt(). */
type ServerResult = {
  xp_earned: number;
  credits_earned: number;
  new_level: number;
  level_up: boolean;
  new_streak: number;
  correct?: number;
  total?: number;
  score?: number;
  best_streak?: number;
};

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="game-surface-raised rounded-xl px-4 py-3 text-center">
      <p
        className={cn(
          "text-[1.15rem] font-semibold tabular-nums",
          tone === "good" && "text-[oklch(0.86_0.12_150)]",
          tone === "bad" && "text-[oklch(0.84_0.15_25)]",
          !tone && "text-foreground",
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-foreground/50">
        {label}
      </p>
    </div>
  );
}

/** End-of-run summary: score, accuracy, rewards and what to do next. */
export function ResultSummary({
  set,
  summary,
  serverResult,
  submitError,
  hydrated = false,
  persistToAccount = false,
  onPlayAgain,
  reviewSearch,
}: {
  set: QuizSet;
  summary: RunSummary;
  serverResult: ServerResult | null;
  submitError: boolean;
  /**
   * True when the result is hydrated from sessionStorage or an owned attempt
   * rather than the live in-memory run.
   */
  hydrated?: boolean;
  /** Signed-in users persist via submit_quiz_attempt; guests stay on this tab. */
  persistToAccount?: boolean;
  onPlayAgain: () => void;
  reviewSearch?: { quiz: string; attempt?: string };
}) {
  const [shared, setShared] = useState(false);
  const pct = Math.round(summary.accuracy * 100);

  // Use server-confirmed values once available; fall back to local estimates.
  const xpDisplay = serverResult ? serverResult.xp_earned : summary.xp;
  const creditsDisplay = serverResult ? serverResult.credits_earned : summary.credits;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(
        `I scored ${summary.correct}/${summary.total} on "${set.title}" in GVRZE.`,
      );
      setShared(true);
      window.setTimeout(() => setShared(false), 2200);
    } catch {
      setShared(false);
    }
  };

  return (
    <QuizLayout width="default" className="mx-auto w-full max-w-3xl pt-8">
      <section className="game-surface relative w-full min-w-0 overflow-x-clip rounded-2xl">
        <div className="relative overflow-hidden rounded-t-2xl">
          <SessionHero
            art={set.art}
            thumbnail={thumbnailForQuizSession(set.id)}
            className="h-36 sm:h-44"
          />
          {pct >= 75 ? <Confetti /> : null}
        </div>
        <div className="relative flex flex-col items-center p-6 text-center sm:p-8">
          <MetaChip tone="bronze">{set.title}</MetaChip>
          <div className="mt-5">
            <ProgressRing value={pct} size={132} label="Accuracy">
              <span className="text-[1.4rem] font-semibold tabular-nums text-foreground">
                {pct}%
              </span>
            </ProgressRing>
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {summary.rating.label}
          </h1>
          <p className="mt-2 max-w-md text-[0.9rem] leading-relaxed text-foreground/60">
            {summary.rating.blurb}
          </p>
          <p className="mt-4 text-[1.05rem] font-semibold text-foreground">
            <AnimatedCounter value={summary.correct} /> / {summary.total} correct
          </p>
        </div>

        <div className="relative min-w-0 px-4 pb-6 sm:px-8 sm:pb-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Correct" value={String(summary.correct)} tone="good" />
            <Stat label="Wrong" value={String(summary.wrong)} tone="bad" />
            <Stat label="Skipped" value={String(summary.skipped)} />
            <Stat label="Time" value={formatDuration(summary.durationMs)} />
            <Stat label="Score" value={String(summary.score)} />
            <Stat label="Best streak" value={String(summary.bestStreak)} />
            <Stat label="XP earned" value={`+${xpDisplay}`} />
            <Stat label="Credits" value={`+${creditsDisplay}`} />
          </div>

          {submitError ? (
            <p className="relative mt-4 flex items-center justify-center gap-2 text-[0.72rem] text-[oklch(0.84_0.15_25)]">
              <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
              Could not save your result. Your score is shown below but was not recorded.
            </p>
          ) : serverResult ? null : persistToAccount ? (
            <p className="relative mt-4 text-center text-[0.72rem] text-foreground/40">Saving…</p>
          ) : (
            <p className="relative mt-4 text-center text-[0.72rem] text-foreground/40">
              Saved for this tab. Sign in to record rewards on your account.
            </p>
          )}

          <div className="relative mt-7 grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <GeoButton
              variant="solid"
              size="lg"
              className="w-full min-w-0 max-w-full px-4 sm:px-8"
              onClick={onPlayAgain}
            >
              <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
              Play again
            </GeoButton>
            {reviewSearch ? (
              <GeoButton variant="dark" size="lg" className="w-full min-w-0 max-w-full px-4 sm:px-8" asChild>
                <Link to="/ggaming/quiz/review" search={reviewSearch}>
                  <ListChecks className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden />
                  Review answers
                </Link>
              </GeoButton>
            ) : null}
            <GeoButton
              variant="ghost"
              size="lg"
              className="w-full min-w-0 max-w-full px-4 sm:px-8"
              onClick={share}
            >
              <Share2 className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden />
              {shared ? "Copied" : "Share result"}
            </GeoButton>
            <GeoButton variant="ghost" size="lg" className="w-full min-w-0 max-w-full px-4 sm:px-8" asChild>
              <Link to="/ggaming">
                <Home className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden />
                Back to hub
              </Link>
            </GeoButton>
          </div>
          <p aria-live="polite" className="sr-only">
            {shared ? "Result copied to clipboard" : ""}
          </p>
        </div>
      </section>
    </QuizLayout>
  );
}
