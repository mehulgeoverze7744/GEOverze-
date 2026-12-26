import { formatCreditsEarnedLabel } from "@/features/rooms/lib/matchResults";
import { matchResultsTokens } from "./MatchResultsLightShell";

type MatchCreditsEarnedProps = {
  credits: number | null | undefined;
  settled: boolean;
  youFinishedFirst?: boolean | null;
  className?: string;
};

/** Prominent credits-earned block on competitive match results. */
export function MatchCreditsEarned({
  credits,
  settled,
  youFinishedFirst,
  className,
}: MatchCreditsEarnedProps) {
  const label = formatCreditsEarnedLabel(credits, settled);
  const finisherHint =
    settled && youFinishedFirst === true
      ? "First to finish this match"
      : settled && youFinishedFirst === false
        ? "Finished after the first player"
        : null;

  return (
    <section
      className={className}
      aria-label="Credits earned"
      data-testid="match-credits-earned"
    >
      <p className={matchResultsTokens.label}>Credits earned</p>
      <p
        className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${
          settled && (credits ?? 0) > 0 ? "text-emerald-700" : "text-[#111827]"
        }`}
      >
        {label}
      </p>
      {finisherHint ? (
        <p className={`mt-1 text-[0.78rem] ${matchResultsTokens.muted}`}>{finisherHint}</p>
      ) : !settled ? (
        <p className={`mt-1 text-[0.78rem] ${matchResultsTokens.muted}`}>Settling rewards…</p>
      ) : null}
    </section>
  );
}