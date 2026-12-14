/** Aggregated summary metrics for the unified history & rewards page. */
import { useMemo } from "react";

import { useCreditProductAchievements } from "@/features/dashboard/hooks/useCreditProductAchievements";
import { GUEST_HISTORY_REWARDS_SUMMARY } from "@/lib/account/guestDefaults";
import { useAccountPlayer } from "@/lib/account/useAccountData";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";

export function useHistoryRewardsSummary() {
  const signedIn = useAuthStore(selectIsSignedIn);
  const player = useAccountPlayer();
  const { achievements } = useCreditProductAchievements();

  return useMemo(() => {
    if (!signedIn) {
      return { ...GUEST_HISTORY_REWARDS_SUMMARY };
    }
    const badgesUnlocked = achievements.length;

    return {
      quizzesCompleted: player.totalQuizzes,
      accuracy: player.accuracy,
      wins: 0,
      creditsEarned: 0,
      badgesUnlocked,
      badgesTotal: badgesUnlocked,
      badgeCompletion: badgesUnlocked > 0 ? 100 : 0,
    };
  }, [achievements.length, player.accuracy, player.totalQuizzes, signedIn]);
}
