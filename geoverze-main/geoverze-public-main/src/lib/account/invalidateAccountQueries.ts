import type { QueryClient } from "@tanstack/react-query";

import { creditProductAchievementsQueryKey } from "@/features/dashboard/hooks/useCreditProductAchievements";
import { dashboardQuizAttemptsQueryKey } from "@/features/dashboard/hooks/useDashboardQuizAttempts";
import { quizProgressStatsQueryKey } from "@/features/dashboard/hooks/useQuizProgressStats";
import { quizRunHistoryQueryKey } from "@/features/history/hooks/useQuizRunHistory";
import { creditHistoryQueryKey } from "@/features/progression/hooks/useCreditHistory";
import { streakStatsQueryKey } from "@/features/progression/data/fetchStreakStats";

/** Drop cached per-user rows on logout or account switch. */
export function invalidateAccountQueries(queryClient: QueryClient | null | undefined) {
  if (!queryClient) return;

  queryClient.removeQueries({ queryKey: ["billing"] });
  queryClient.removeQueries({ queryKey: ["myMembership"] });
  queryClient.removeQueries({ queryKey: ["creditHistory"] });
  queryClient.removeQueries({ queryKey: creditHistoryQueryKey });
  queryClient.removeQueries({ queryKey: streakStatsQueryKey });
  queryClient.removeQueries({ queryKey: creditProductAchievementsQueryKey });
  queryClient.removeQueries({ queryKey: dashboardQuizAttemptsQueryKey });
  queryClient.removeQueries({ queryKey: quizProgressStatsQueryKey });
  queryClient.removeQueries({ queryKey: ["advanced-analytics"] });
  queryClient.removeQueries({ queryKey: ["isMockTester"] });
  queryClient.removeQueries({ queryKey: quizRunHistoryQueryKey });
}