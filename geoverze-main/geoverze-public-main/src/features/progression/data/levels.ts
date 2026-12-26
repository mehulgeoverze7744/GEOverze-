/** Level ladder placeholders. */
export type LevelTier = {
  level: number;
  title: string;
  reward: string;
};

export const LEVELS: readonly LevelTier[] = [
  { level: 12, title: "Navigator", reward: "Navigator badge" },
  { level: 13, title: "Surveyor", reward: "Surveyor badge" },
  { level: 14, title: "Cartographer", reward: "Bronze map frame" },
  { level: 15, title: "Pathfinder", reward: "Pathfinder badge + 10 credits" },
  { level: 16, title: "Explorer", reward: "Seasonal avatar finish" },
  { level: 17, title: "Voyager", reward: "Mystery reward crate" },
  { level: 18, title: "Geographer", reward: "Custom profile banner" },
  { level: 20, title: "Atlas Keeper", reward: "Atlas Keeper title" },
] as const;

export type Milestone = {
  level: number;
  label: string;
  description: string;
};

export const MILESTONES: readonly Milestone[] = [
  { level: 15, label: "Pathfinder", description: "Unlocks credit boosts on daily challenges." },
  { level: 20, label: "Atlas Keeper", description: "Unlocks seasonal reward track." },
  { level: 25, label: "Continental", description: "Unlocks merchandise reward preview." },
  { level: 30, label: "Planetary", description: "Unlocks the mystery reward vault." },
] as const;
