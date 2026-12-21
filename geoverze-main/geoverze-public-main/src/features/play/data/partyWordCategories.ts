/** Shared Draw & Guess / GeoSus category ids. Geography is one group among many. */
export const PARTY_WORD_CATEGORY_IDS = [
  "everyday_objects",
  "food_drinks",
  "animals_nature",
  "entertainment_pop",
  "lifestyle_activities",
  "professions_people",
  "technology_gaming",
  "funny_concepts",
  "geography_countries",
  "capitals_flags",
  "landmarks_monuments",
  "maps_physical",
  "space_astronomy",
  "planets_universe",
] as const;

export type PartyWordCategory = (typeof PARTY_WORD_CATEGORY_IDS)[number];
export type PartyWordDifficulty = "easy" | "medium" | "hard";

export type PartyWordCategoryMeta = {
  id: PartyWordCategory;
  label: string;
  emoji: string;
  /** Default difficulty band this category leans toward when mixed. */
  typicalDifficulty: PartyWordDifficulty;
};

export const PARTY_WORD_CATEGORIES: readonly PartyWordCategoryMeta[] = [
  { id: "everyday_objects", label: "Everyday Objects", emoji: "📱", typicalDifficulty: "easy" },
  { id: "food_drinks", label: "Food & Drinks", emoji: "🍕", typicalDifficulty: "easy" },
  { id: "animals_nature", label: "Animals & Nature", emoji: "🐧", typicalDifficulty: "easy" },
  { id: "entertainment_pop", label: "Entertainment", emoji: "🎬", typicalDifficulty: "medium" },
  { id: "lifestyle_activities", label: "Lifestyle & Activities", emoji: "🏕️", typicalDifficulty: "easy" },
  { id: "professions_people", label: "Professions", emoji: "🧑‍🍳", typicalDifficulty: "medium" },
  { id: "technology_gaming", label: "Tech & Gaming", emoji: "🎮", typicalDifficulty: "medium" },
  { id: "funny_concepts", label: "Funny Concepts", emoji: "😂", typicalDifficulty: "hard" },
  { id: "geography_countries", label: "Countries & Regions", emoji: "🗺️", typicalDifficulty: "medium" },
  { id: "capitals_flags", label: "Capitals & Cities", emoji: "🏛️", typicalDifficulty: "medium" },
  { id: "landmarks_monuments", label: "Famous Landmarks", emoji: "🗼", typicalDifficulty: "medium" },
  { id: "maps_physical", label: "Rivers & Mountains", emoji: "⛰️", typicalDifficulty: "medium" },
  { id: "space_astronomy", label: "Space & Astronomy", emoji: "🔭", typicalDifficulty: "medium" },
  { id: "planets_universe", label: "Planets & Universe", emoji: "🪐", typicalDifficulty: "medium" },
] as const;

export const GEOGRAPHY_SPACE_CATEGORY_IDS = [
  "geography_countries",
  "capitals_flags",
  "landmarks_monuments",
  "maps_physical",
  "space_astronomy",
  "planets_universe",
] as const satisfies readonly PartyWordCategory[];

export const PARTY_ONLY_CATEGORY_IDS = PARTY_WORD_CATEGORY_IDS.filter(
  (id) => !GEOGRAPHY_SPACE_CATEGORY_IDS.includes(id as (typeof GEOGRAPHY_SPACE_CATEGORY_IDS)[number]),
);
