import type { QuizMode } from "@/stores/quizStore";
import type { QuizQuestion } from "../data/types.ts";
import { isEmojiLifelineEligible } from "./emojiLifeline.ts";

/**
 * First N Solo questions show answer options for free.
 * Change this single constant (and the matching SQL function) to shift the split.
 */
export const SOLO_GUIDED_QUESTION_COUNT = 5;

export type SoloQuizPhase = "guided" | "challenge";

export function isSoloQuizPlayMode(mode: QuizMode): boolean {
  return mode === "solo";
}

/** `index` is 0-based in the authoritative play sequence. */
export function soloQuizPhaseForIndex(
  index: number,
  guidedCount: number = SOLO_GUIDED_QUESTION_COUNT,
): SoloQuizPhase {
  return index < guidedCount ? "guided" : "challenge";
}

export function isSoloRevealCompatible(question: QuizQuestion): boolean {
  return question.type === "single" || question.type === "typed" || question.type === "image";
}

export function shouldAutoShowSoloOptions(
  mode: QuizMode,
  index: number,
  question: QuizQuestion,
  guidedCount: number = SOLO_GUIDED_QUESTION_COUNT,
): boolean {
  return (
    isSoloQuizPlayMode(mode) &&
    isSoloRevealCompatible(question) &&
    soloQuizPhaseForIndex(index, guidedCount) === "guided"
  );
}

export function shouldOfferSoloPaidLifeline(
  mode: QuizMode,
  index: number,
  question: QuizQuestion,
  guidedCount: number = SOLO_GUIDED_QUESTION_COUNT,
): boolean {
  return (
    isSoloQuizPlayMode(mode) &&
    isSoloRevealCompatible(question) &&
    soloQuizPhaseForIndex(index, guidedCount) === "challenge"
  );
}

/** PvP / Multiplayer keep the previous Emoji Fun–only lifeline. */
export function shouldOfferLegacyEmojiLifeline(
  mode: QuizMode,
  quizId: string | undefined,
  question: QuizQuestion,
): boolean {
  return !isSoloQuizPlayMode(mode) && isEmojiLifelineEligible(quizId, question);
}

export function shouldChargeForOptionReveal(
  mode: QuizMode,
  index: number,
  question: QuizQuestion,
  quizId: string | undefined,
  guidedCount: number = SOLO_GUIDED_QUESTION_COUNT,
): boolean {
  return (
    shouldOfferSoloPaidLifeline(mode, index, question, guidedCount) ||
    shouldOfferLegacyEmojiLifeline(mode, quizId, question)
  );
}
