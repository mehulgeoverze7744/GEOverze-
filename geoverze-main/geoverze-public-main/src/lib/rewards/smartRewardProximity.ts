/** Client-safe mirror of database reward proximity classification (keep in sync with SQL). */

export type RewardProximityState = "NOT_NEAR" | "NEAR_REWARD" | "REWARD_UNLOCKED";

export type RewardAlertEventType = "NEAR_REWARD" | "REWARD_UNLOCKED" | "REWARD_CLAIMED";

export const REWARD_NEAR_THRESHOLD = 100;

export function creditsRemaining(requiredCredits: number, availableCredits: number): number {
  return requiredCredits - availableCredits;
}

export function classifyRewardProximity(
  availableCredits: number,
  requiredCredits: number,
): RewardProximityState {
  if (requiredCredits <= 0) return "NOT_NEAR";
  const remaining = creditsRemaining(requiredCredits, availableCredits);
  if (remaining <= 0) return "REWARD_UNLOCKED";
  if (remaining <= REWARD_NEAR_THRESHOLD) return "NEAR_REWARD";
  return "NOT_NEAR";
}

/** Whether a NEAR_REWARD notification should fire on this transition. */
export function shouldEmitNearRewardEvent(
  previous: RewardProximityState,
  next: RewardProximityState,
): boolean {
  return previous === "NOT_NEAR" && next === "NEAR_REWARD";
}

/** Whether an unlock notification should fire (including NOT_NEAR → UNLOCKED). */
export function shouldEmitUnlockRewardEvent(
  previous: RewardProximityState,
  next: RewardProximityState,
): boolean {
  return next === "REWARD_UNLOCKED" && previous !== "REWARD_UNLOCKED";
}

/** Near re-arms only after leaving the near band and re-entering from NOT_NEAR. */
export function nextNearCycle(previous: RewardProximityState, next: RewardProximityState, priorCycle: number): number {
  if (shouldEmitNearRewardEvent(previous, next)) return priorCycle + 1;
  return priorCycle;
}

export function unlockEventCycleKey(
  previous: RewardProximityState,
  next: RewardProximityState,
  priorUnlockGeneration: number,
): number {
  if (shouldEmitUnlockRewardEvent(previous, next)) return priorUnlockGeneration + 1;
  return priorUnlockGeneration;
}

/** While eligible, do not emit another unlock for the same generation. */
export function staysEligibleWithoutNewUnlock(
  previous: RewardProximityState,
  next: RewardProximityState,
): boolean {
  return previous === "REWARD_UNLOCKED" && next === "REWARD_UNLOCKED";
}