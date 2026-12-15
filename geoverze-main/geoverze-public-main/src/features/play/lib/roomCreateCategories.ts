import { Sparkles } from "lucide-react";

import { QUIZ_CATEGORIES, type QuizCategory } from "../data/categories.ts";
import { GAME_TYPES, type GameType } from "../data/gameTypes.ts";

/** Live party games surfaced on PvP / multiplayer create (not quiz catalogue rows). */
export const ROOM_CREATE_LIVE_GAME_TYPE_IDS = ["draw-guess", "geography-imposter"] as const;

export function getRoomCreateLiveGameTypes(): GameType[] {
  const wanted = new Set<string>(ROOM_CREATE_LIVE_GAME_TYPE_IDS);
  return GAME_TYPES.filter((type) => wanted.has(type.id) && type.to);
}

/** Categories browsable when creating PvP / multiplayer rooms (catalog + emoji-fun). */
export function getRoomCreateCategories(): QuizCategory[] {
  const emojiType = GAME_TYPES.find((type) => type.id === "emoji-fun");
  const emojiCategory: QuizCategory | null = emojiType
    ? {
        id: "emoji-fun",
        title: emojiType.title,
        description: emojiType.description,
        icon: Sparkles,
        art: emojiType.art,
        difficulty: "Easy",
        questions: 40,
        minutes: 8,
        popularity: 91,
        isNew: true,
        trending: true,
      }
    : null;

  if (!emojiCategory || QUIZ_CATEGORIES.some((c) => c.id === "emoji-fun")) {
    return [...QUIZ_CATEGORIES];
  }
  return [...QUIZ_CATEGORIES, emojiCategory];
}