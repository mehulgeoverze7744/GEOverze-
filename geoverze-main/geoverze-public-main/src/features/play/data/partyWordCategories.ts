/** Shared Draw & Guess / GeoSus category ids shown on create screens. */
export const PARTY_WORD_CATEGORY_IDS = [
  "geography_countries",
  "capitals_flags",
  "landmarks_monuments",
  "maps_physical",
  "space_astronomy",
  "planets_universe",
  "everyday_objects",
  "food_drinks",
  "animals_nature",
  "technology_gaming",
  "sports_games",
  "transport_vehicles",
  "entertainment_pop",
  "science_inventions",
  "history_culture",
] as const;

export type PartyWordCategory = (typeof PARTY_WORD_CATEGORY_IDS)[number];
export type PartyWordDifficulty = "easy" | "medium" | "hard";

/** Still accepted by Postgres enums and old rooms; hidden from new room setup. */
export const LEGACY_PARTY_WORD_CATEGORY_IDS = [
  "lifestyle_activities",
  "professions_people",
  "funny_concepts",
] as const;

export type LegacyPartyWordCategory = (typeof LEGACY_PARTY_WORD_CATEGORY_IDS)[number];

export type AnyPartyWordCategory = PartyWordCategory | LegacyPartyWordCategory;

export type PartyWordCategoryMeta = {
  id: PartyWordCategory;
  label: string;
  emoji: string;
  typicalDifficulty: PartyWordDifficulty;
};

export const PARTY_WORD_CATEGORIES: readonly PartyWordCategoryMeta[] = [
  { id: "geography_countries", label: "Countries & Regions", emoji: "🗺️", typicalDifficulty: "medium" },
  { id: "capitals_flags", label: "Capitals & Cities", emoji: "🏛️", typicalDifficulty: "medium" },
  { id: "landmarks_monuments", label: "Famous Landmarks", emoji: "🗼", typicalDifficulty: "medium" },
  { id: "maps_physical", label: "Rivers & Mountains", emoji: "⛰️", typicalDifficulty: "medium" },
  { id: "space_astronomy", label: "Space & Astronomy", emoji: "🔭", typicalDifficulty: "medium" },
  { id: "planets_universe", label: "Planets & Universe", emoji: "🪐", typicalDifficulty: "medium" },
  { id: "everyday_objects", label: "Everyday Objects", emoji: "📱", typicalDifficulty: "easy" },
  { id: "food_drinks", label: "Food & Drinks", emoji: "🍕", typicalDifficulty: "easy" },
  { id: "animals_nature", label: "Animals & Nature", emoji: "🐧", typicalDifficulty: "easy" },
  { id: "technology_gaming", label: "Technology & Gadgets", emoji: "💻", typicalDifficulty: "medium" },
  { id: "sports_games", label: "Sports & Games", emoji: "⚽", typicalDifficulty: "easy" },
  { id: "transport_vehicles", label: "Transport & Vehicles", emoji: "🚆", typicalDifficulty: "easy" },
  { id: "entertainment_pop", label: "Entertainment & Pop Culture", emoji: "🎬", typicalDifficulty: "medium" },
  { id: "science_inventions", label: "Science & Inventions", emoji: "🔬", typicalDifficulty: "medium" },
  { id: "history_culture", label: "History & Culture", emoji: "🏺", typicalDifficulty: "medium" },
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

export function isPartyWordCategory(value: string): value is PartyWordCategory {
  return (PARTY_WORD_CATEGORY_IDS as readonly string[]).includes(value);
}