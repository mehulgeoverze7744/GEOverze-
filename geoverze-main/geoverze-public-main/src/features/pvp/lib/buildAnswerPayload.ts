import type { QuizQuestion } from "@/features/quiz/data/types";
import { normalizeCompetitiveAnswerForServer } from "@/features/quiz/lib/emojiLifeline";

/** Build the answer payload sent to submit_pvp_attempt() / submit_multiplayer_attempt(). */
export function buildAnswerPayload(
  answers: Record<string, { questionId: string; value: string[] | null; skipped: boolean }>,
  validQuestionIds: readonly string[],
  questions?: readonly QuizQuestion[],
) {
  const validIds = new Set(validQuestionIds);
  const questionsById = new Map(questions?.map((q) => [q.id, q]) ?? []);
  const staleIds: string[] = [];

  const payload = Object.values(answers)
    .filter((answer) => {
      if (validIds.has(answer.questionId)) return true;
      staleIds.push(answer.questionId);
      return false;
    })
    .map((answer) => ({
      question_id: answer.questionId,
      value: (() => {
        const question = questionsById.get(answer.questionId);
        const raw = answer.skipped ? null : answer.value;
        if (!question) return raw;
        return normalizeCompetitiveAnswerForServer(raw, question, questions);
      })(),
      skipped: answer.skipped,
    }));

  if (import.meta.env?.DEV && staleIds.length > 0) {
    console.warn("[buildAnswerPayload] Excluded stale answer question IDs:", staleIds);
  }

  return payload;
}
