import { Sparkles } from "lucide-react";

import { QUIZ_CATEGORIES, type QuizCategory } from "../data/categories";
import { GAME_TYPES } from "../data/gameTypes";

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