import { useQuery } from "@tanstack/react-query";

import { useStreakStats } from "@/features/progression/hooks/useStreakStats";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useAccountPlayer } from "@/lib/account/useAccountData";
import { selectIsSignedIn, selectUser, useAuthStore } from "@/stores/authStore";

import { fetchAdvancedAnalytics } from "../data/fetchAdvancedAnalytics";
import { guestExplorerAnalytics } from "./guestExplorerAnalytics";

/** Aggregated explorer analytics from live quiz attempts when Pro, else standard stats. */
export function useExplorerAnalytics() {
  const signedIn = useAuthStore(selectIsSignedIn);
  const player = useAccountPlayer();
  const { stats: streak } = useStreakStats();
  const { can } = useEntitlements();
  const user = useAuthStore(selectUser);

  const advancedQuery = useQuery({
    queryKey: ["advanced-analytics", user?.id],
    queryFn: () => fetchAdvancedAnalytics(user!.id),
    enabled: signedIn && Boolean(user?.id) && can.advancedAnalytics,
    staleTime: 30_000,
  });

  if (!signedIn) {
    return guestExplorerAnalytics();
  }

  const countriesRemaining = player.countriesTotal - player.countriesExplored;
  const explorationPct = Math.round((player.countriesExplored / player.countriesTotal) * 100);
  const advanced = advancedQuery.data;

  return {
    isPro: can.advancedAnalytics,
    advancedLoading: advancedQuery.isPending,
    hero: {
      totalQuizzes: advanced?.totalQuizzes ?? player.totalQuizzes,
      accuracy: advanced?.accuracy ?? player.accuracy,
      countriesExplored: player.countriesExplored,
      countriesTotal: player.countriesTotal,
      currentStreak: streak.current,
    },
    performanceHistory: (advanced?.trend ?? []) as readonly {
      label: string;
      accuracy: number;
      quizzes: number;
    }[],
    categories:
      advanced?.categories.map((track) => ({
        id: track.id,
        label: track.label,
        value: track.accuracy,
        detail: `${track.quizzes} quizzes · ${track.accuracy}%`,
      })) ?? [],
    strengths: advanced?.strengths ?? [],
    weaknesses: advanced?.weaknesses ?? [],
    exploration: {
      explored: player.countriesExplored,
      total: player.countriesTotal,
      remaining: countriesRemaining,
      pct: explorationPct,
    },
    gameModes: [
      { id: "solo", label: "Solo", wins: advanced?.soloCount ?? 0 },
      { id: "pvp", label: "PvP", wins: advanced?.pvpCount ?? 0 },
      {
        id: "multiplayer",
        label: "Multiplayer",
        wins: advanced?.multiplayerCount ?? 0,
      },
    ],
    winRate: 0,
    consistency: {
      current: streak.current,
      longest: streak.longest,
      recentActivity: streak.week.map((day) => day.done),
    },
    supporting: {
      hoursLearned: 0,
      hoursDecimals: 1,
      questionsAnswered: advanced?.answered ?? player.totalQuizzes,
      averageScore: advanced?.accuracy ?? player.accuracy,
    },
  };
}

export type ExplorerAnalytics = ReturnType<typeof useExplorerAnalytics>;
