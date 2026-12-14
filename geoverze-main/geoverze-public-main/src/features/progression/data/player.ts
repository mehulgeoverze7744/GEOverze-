/**
 * Placeholder player progression snapshot.
 *
 * Every number here is illustrative. Shapes match what the future backend will
 * return, so wiring a real API means replacing this module only.
 */

export type PlayerSnapshot = {
  level: number;
  levelTitle: string;
  xp: number;
  /** XP required to reach the next level, measured from level start. */
  xpIntoLevel: number;
  xpForLevel: number;
  credits: number;
  monthlyGoal: number;
  currentStreak: number;
  longestStreak: number;
  accuracy: number;
  totalQuizzes: number;
  countriesExplored: number;
  countriesTotal: number;
  favoriteCategory: string;
};

import { GUEST_PLAYER_SNAPSHOT } from "@/lib/account/guestDefaults";

/** Default progression snapshot (guest / signed-out demo mode). */
export const PLAYER: PlayerSnapshot = { ...GUEST_PLAYER_SNAPSHOT };

/** Monthly credit tracker shown across progression surfaces. */
export const MONTHLY_CREDITS = {
  goal: 100,
  rewardLabel: "GVRZE rewards",
  note: "Monthly earning progress resets each calendar month. Unused credits follow the rollover window for your plan.",
} as const;

/** @deprecated Use MONTHLY_CREDITS — kept for import compatibility during cutover. */
export const REDEMPTION = MONTHLY_CREDITS;
