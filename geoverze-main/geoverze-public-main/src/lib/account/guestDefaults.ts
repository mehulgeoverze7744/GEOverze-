/**
 * Canonical zero-state for visitors who are not signed in.
 * Frontend presentation only — never written to Supabase.
 */
import type { PlayerSnapshot } from "@/features/progression/data/player";

export const GUEST_PLAYER_SNAPSHOT: PlayerSnapshot = {
  level: 1,
  levelTitle: "Explorer",
  xp: 0,
  xpIntoLevel: 0,
  xpForLevel: 1_000,
  credits: 0,
  monthlyGoal: 0,
  currentStreak: 0,
  longestStreak: 0,
  accuracy: 0,
  totalQuizzes: 0,
  countriesExplored: 0,
  countriesTotal: 195,
  favoriteCategory: "",
} as const;

/** Empty summaries for guest history surfaces. */
export const GUEST_HISTORY_REWARDS_SUMMARY = {
  quizzesCompleted: 0,
  accuracy: 0,
  wins: 0,
  creditsEarned: 0,
  badgesUnlocked: 0,
  badgesTotal: 0,
  badgeCompletion: 0,
} as const;