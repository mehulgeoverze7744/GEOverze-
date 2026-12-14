import type { ExplorerAnalytics } from "./explorerAnalytics";

/** Zeroed explorer analytics for visitors (no static placeholder stats). */
export function guestExplorerAnalytics(): ExplorerAnalytics {
  return {
    isPro: false,
    advancedLoading: false,
    hero: {
      totalQuizzes: 0,
      accuracy: 0,
      countriesExplored: 0,
      countriesTotal: 195,
      currentStreak: 0,
    },
    performanceHistory: [],
    categories: [],
    strengths: [],
    weaknesses: [],
    exploration: {
      explored: 0,
      total: 195,
      remaining: 195,
      pct: 0,
    },
    gameModes: [
      { id: "solo", label: "Solo", wins: 0 },
      { id: "pvp", label: "PvP", wins: 0 },
      { id: "multiplayer", label: "Multiplayer", wins: 0 },
    ],
    winRate: 0,
    consistency: {
      current: 0,
      longest: 0,
      recentActivity: [false, false, false, false, false, false, false],
    },
    supporting: {
      hoursLearned: 0,
      hoursDecimals: 1,
      questionsAnswered: 0,
      averageScore: 0,
    },
  };
}