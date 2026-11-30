import type { CreatorRecord, CreatorTier, VerificationState } from "@/features/creators/types";

export { daysSince } from "@/lib/format";

export const creatorTiers: CreatorTier[] = ["Bronze", "Silver", "Gold", "Partner"];
export const verificationStates: VerificationState[] = [
  "Pending",
  "Verified",
  "Rejected",
  "Suspended",
];

export const monthLabels = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export interface CreatorStatsSummary {
  total: number;
  verified: number;
  pending: number;
  active: number;
  inactive: number;
  publishedQuizzes: number;
  averageRating: number;
  monthlyGrowth: number;
}

export function uniqueCreatorCountries(list: CreatorRecord[]): string[] {
  return [...new Set(list.map((creator) => creator.country).filter((country) => country && country !== "—"))].sort();
}

export function summarizeCreators(list: CreatorRecord[]): CreatorStatsSummary {
  const total = list.length;
  const verified = list.filter((c) => c.verification === "Verified").length;
  const pending = list.filter((c) => c.verification === "Pending").length;
  const active = list.filter((c) => c.activityState === "Active" && c.status === "active").length;
  const publishedQuizzes = list.reduce((sum, c) => sum + c.publishedQuizzes, 0);
  const averageRating = total
    ? Math.round((list.reduce((sum, c) => sum + c.rating, 0) / total) * 10) / 10
    : 0;
  const joinedLast30 = list.filter((c) => {
    const age = Date.now() - Date.parse(c.joinDate);
    return Number.isFinite(age) && age <= 30 * 86400000;
  }).length;
  return {
    total,
    verified,
    pending,
    active,
    inactive: total - active,
    publishedQuizzes,
    averageRating,
    monthlyGrowth: total ? Math.round((joinedLast30 / total) * 1000) / 10 : 0,
  };
}

/** Normalized 0-100 signup trend for the growth chart. */
export function creatorGrowthSeries(list: CreatorRecord[]): number[] {
  const buckets = Array.from({ length: 12 }, () => 0);
  const now = Date.now();
  for (const creator of list) {
    const daysAgo = Math.max(0, Math.floor((now - Date.parse(creator.joinDate)) / 86400000));
    const monthsAgo = Math.min(11, Math.floor(daysAgo / 30));
    buckets[11 - monthsAgo] = (buckets[11 - monthsAgo] ?? 0) + 1;
  }
  const max = Math.max(1, ...buckets);
  return buckets.map((value) => Math.round((value / max) * 100));
}

export function creatorTierSeries(list: CreatorRecord[]): { labels: string[]; series: number[] } {
  const counts = creatorTiers.map((tier) => list.filter((c) => c.tier === tier).length);
  const max = Math.max(1, ...counts);
  return {
    labels: creatorTiers.map((tier, i) => `${tier} (${counts[i]})`),
    series: counts.map((value) => Math.round((value / max) * 100)),
  };
}
