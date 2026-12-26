/** Whether competitive participants finished with the same top score (draw). */
export function isScoreDraw<T extends { score: number | null; submitted_at?: string | null }>(
  participants: readonly T[],
): boolean {
  const graded = participants.filter((p) => p.submitted_at != null && p.score != null);
  if (graded.length < 2) return false;
  const top = Math.max(...graded.map((p) => p.score as number));
  const leaders = graded.filter((p) => p.score === top);
  return leaders.length > 1;
}

export function formatStatOrDash(value: number | null | undefined, ready: boolean): string {
  if (value != null) return String(value);
  return ready ? "—" : "…";
}

export function formatCorrectLine(
  correct: number | null | undefined,
  total: number | null | undefined,
  ready: boolean,
): string {
  if (correct != null && total != null) return `${correct}/${total}`;
  if (!ready) return "…";
  return `—/${total ?? "—"}`;
}

export function formatCreditsEarnedLabel(credits: number | null | undefined, settled: boolean): string {
  if (!settled) return "Confirming…";
  const amount = credits ?? 0;
  return amount > 0 ? `+${amount} CREDITS` : "0 CREDITS";
}