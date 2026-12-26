import type { TierId } from "../data/plans";
import type { UserMembership } from "./membership";

/** Shown on solo quiz surfaces — not tied to subscription allowances. */
export const SOLO_QUIZ_ACCESS_LABEL = "FREE · UNLIMITED";

export function formatCompetitiveAllowanceLine(
  limit: number | null | undefined,
  mode: "pvp" | "multiplayer",
): string {
  if (limit == null) {
    return mode === "pvp" ? "Unlimited PvP" : "Unlimited Multiplayer";
  }
  const noun = mode === "pvp" ? "PvP duels" : "Multiplayer quizzes";
  return `${limit} ${noun}/month`;
}

export function isCompetitiveQuotaExhausted(
  membership: UserMembership,
  mode: "pvp" | "multiplayer",
): boolean {
  const limit = mode === "pvp" ? membership.pvpLimit : membership.multiplayerLimit;
  if (limit == null) return false;
  const used =
    mode === "pvp" ? membership.quizUsage.pvpCount : membership.quizUsage.multiplayerCount;
  return used >= limit;
}

/** Upgrade copy when PvP or multiplayer calendar allowance is genuinely exhausted. */
export function competitiveQuotaUpgradePrompt(
  membership: UserMembership,
  mode: "pvp" | "multiplayer",
): { requiredTier: TierId; title: string; description: string } {
  const modeTitle = mode === "pvp" ? "PvP" : "multiplayer";
  const limit = mode === "pvp" ? membership.pvpLimit : membership.multiplayerLimit;
  const used =
    mode === "pvp" ? membership.quizUsage.pvpCount : membership.quizUsage.multiplayerCount;

  if (membership.tier === "explorer") {
    return {
      requiredTier: "basic",
      title: `Monthly ${modeTitle} allowance used`,
      description: `You have used all ${limit ?? 2} ${modeTitle.toLowerCase()} sessions this calendar month (${used} used). Explorer includes 2 PvP duels and 2 multiplayer quizzes per month. Upgrade to Basic for 30 of each, or Pro for unlimited.`,
    };
  }

  if (membership.tier === "basic") {
    return {
      requiredTier: "pro",
      title: `Monthly ${modeTitle} allowance used`,
      description: `You have used all ${limit ?? 30} ${modeTitle.toLowerCase()} sessions this calendar month (${used} used). Basic includes 30 PvP duels and 30 multiplayer quizzes per month. Upgrade to Pro for unlimited access.`,
    };
  }

  return {
    requiredTier: "pro",
    title: `Monthly ${modeTitle} allowance used`,
    description: `Your ${modeTitle.toLowerCase()} allowance for this calendar month is exhausted.`,
  };
}

export function competitiveRemainingHint(
  membership: UserMembership,
  mode: "pvp" | "multiplayer",
): string | null {
  const limit = mode === "pvp" ? membership.pvpLimit : membership.multiplayerLimit;
  if (limit == null) return null;
  const used =
    mode === "pvp" ? membership.quizUsage.pvpCount : membership.quizUsage.multiplayerCount;
  const left = Math.max(limit - used, 0);
  if (left <= 0) return null;
  const label = mode === "pvp" ? "PvP duels" : "Multiplayer quizzes";
  return `${left} of ${limit} ${label} left this month`;
}
