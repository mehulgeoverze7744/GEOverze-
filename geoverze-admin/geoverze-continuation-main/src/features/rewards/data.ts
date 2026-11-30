import { parseIsoDate } from "@/features/users/format";
import type { Reward } from "@/features/rewards/types";

export interface RewardSummary {
  total: number;
  active: number;
  claims: number;
  creditsSpent: number;
  expiringSoon: number;
}

export function summarizeRewards(list: Reward[]): RewardSummary {
  return {
    total: list.length,
    active: list.filter((reward) => reward.status === "active").length,
    claims: list.reduce((sum, reward) => sum + reward.claims, 0),
    creditsSpent: list.reduce((sum, reward) => sum + reward.claims * reward.creditsRequired, 0),
    expiringSoon: list.filter((reward) => {
      const expires = parseIsoDate(reward.expiresAt);
      if (!expires) return false;
      return expires.getTime() - Date.now() < 45 * 86400000;
    }).length,
  };
}
