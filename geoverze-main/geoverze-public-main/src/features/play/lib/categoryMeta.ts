import { QUIZ_CATEGORIES } from "../data/categories";

export function categoryMeta(categoryId: string) {
  if (categoryId === "emoji-fun") {
    return {
      title: "Emoji & Fun Quizzes",
      description:
        "Decode emoji, letter and number rebuses for countries, capitals, landmarks and the words of the map.",
    };
  }
  const match = QUIZ_CATEGORIES.find((category) => category.id === categoryId);
  return {
    title: match?.title ?? categoryId,
    description:
      match?.description ?? "Browse every published set in this section, then pick one to play.",
  };
}

export function isKnownCategoryId(categoryId: string) {
  return categoryId === "emoji-fun" || QUIZ_CATEGORIES.some((c) => c.id === categoryId);
}