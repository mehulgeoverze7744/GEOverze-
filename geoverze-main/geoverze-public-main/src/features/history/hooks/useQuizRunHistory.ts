import { useQuery } from "@tanstack/react-query";

import {
  fetchDashboardQuizAttempts,
  QUIZ_HISTORY_LIMIT,
} from "@/features/dashboard/data/fetchDashboardQuizAttempts";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";

import type { QuizMode, QuizResult, QuizRun } from "../data/history";

export const quizRunHistoryQueryKey = ["quizRunHistory"] as const;

function mapMode(raw: string): QuizMode {
  const mode = raw.trim().toLowerCase();
  if (mode === "pvp") return "pvp";
  if (mode === "multiplayer") return "multiplayer";
  if (mode === "daily") return "daily";
  return "solo";
}

function mapResult(score: number, total: number): QuizResult {
  if (total <= 0) return "complete";
  const pct = score / total;
  if (pct >= 0.8) return "win";
  if (pct < 0.5) return "loss";
  return "complete";
}

function mapAttempt(row: Awaited<ReturnType<typeof fetchDashboardQuizAttempts>>[number]): QuizRun {
  return {
    id: row.id,
    title: row.title,
    mode: mapMode(row.mode),
    score: row.score,
    total: row.total,
    playedAt: row.completedAt,
    duration: Math.max(0, Math.round(row.durationMs / 1000)),
    result: mapResult(row.score, row.total),
    credits: row.creditsEarned,
  };
}

/** Live quiz run history for the signed-in user; empty for guests. */
export function useQuizRunHistory() {
  const signedIn = useAuthStore(selectIsSignedIn);
  const userId = useAuthStore((s) => s.user?.id);

  const query = useQuery({
    queryKey: [...quizRunHistoryQueryKey, userId] as const,
    queryFn: async () => {
      const rows = await fetchDashboardQuizAttempts(userId as string, QUIZ_HISTORY_LIMIT);
      return rows.map(mapAttempt);
    },
    enabled: signedIn && Boolean(userId),
    staleTime: 30_000,
  });

  return {
    runs: signedIn ? (query.data ?? []) : [],
    loading: signedIn && query.isPending,
    error:
      query.error instanceof Error ? query.error.message : query.error ? String(query.error) : null,
  };
}