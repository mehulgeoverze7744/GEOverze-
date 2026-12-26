import type { Choice, QuizQuestion } from "../data/types.ts";
import type { AnswerValue } from "./session.ts";
import { isEmojiFunQuizId } from "./emojiMedia.ts";

function normalise(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");
}

export function isEmojiLifelineEligible(quizId: string | undefined, question: QuizQuestion): boolean {
  if (!isEmojiFunQuizId(quizId)) return false;
  return question.type === "single" || question.type === "typed";
}

export function shuffleChoices<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normaliseCompetitiveText(text: string) {
  return normalise(text);
}

/**
 * Map emoji-style answers (typed labels, lifeline ids) to canonical option ids for
 * server grading on single/image questions.
 */
export function normalizeCompetitiveAnswerForServer(
  value: string[] | null,
  question: QuizQuestion,
  pool?: readonly QuizQuestion[],
): string[] | null {
  if (!value?.length) return value;

  if (question.type === "single" || question.type === "image") {
    const picked = value[0]!;
    if (question.options.some((o) => o.id === picked)) return value;

    if (picked.startsWith("lifeline-")) {
      const lifeline = lifelineOptionsForQuestion(question, pool ? [...pool] : undefined);
      const choice = lifeline.find((o) => o.id === picked);
      const label = choice?.label;
      if (label) {
        const canonical = question.options.find(
          (o) => normaliseCompetitiveText(o.label) === normaliseCompetitiveText(label),
        );
        if (canonical) return [canonical.id];
      }
    }

    const byLabel = question.options.find(
      (o) => normaliseCompetitiveText(o.label) === normaliseCompetitiveText(picked),
    );
    if (byLabel) return [byLabel.id];
  }

  if (question.type === "typed") {
    return normalizeTypedAnswerForServer(value, question, pool);
  }

  return value;
}

/** Map lifeline MC ids to typed labels before competitive submit RPCs grade on the server. */
export function normalizeTypedAnswerForServer(
  value: string[] | null,
  question: QuizQuestion,
  pool?: readonly QuizQuestion[],
): string[] | null {
  if (!value || value.length === 0 || question.type !== "typed") return value;

  const picked = value[0];
  if (!picked || !picked.startsWith("lifeline-")) return value;

  const options = lifelineOptionsForQuestion(question, pool ? [...pool] : undefined);
  const match = options.find((o) => o.id === picked);
  if (match?.label) return [match.label];
  return value;
}

export function lifelineOptionsForQuestion(
  question: QuizQuestion,
  poolFromSet?: QuizQuestion[],
): Choice[] {
  if (question.type === "single" || question.type === "image") {
    return shuffleChoices(question.options);
  }

  if (question.type === "typed") {
    const correct = question.accepted[0] ?? "Unknown";
    const distractors = pickTypedDistractors(question, poolFromSet ?? [], correct);
    const labels = shuffleChoices([correct, ...distractors.slice(0, 3)]);
    return labels.map((label, index) => ({
      id: `lifeline-${index}`,
      label,
    }));
  }

  return [];
}

function pickTypedDistractors(
  question: QuizQuestion & { type: "typed" },
  pool: QuizQuestion[],
  correct: string,
): string[] {
  const normCorrect = normalise(correct);
  const collected: string[] = [];

  for (const other of pool) {
    if (other.id === question.id) continue;
    let candidate: string | undefined;
    if (other.type === "typed" && other.accepted[0]) {
      candidate = other.accepted[0];
    } else if (
      (other.type === "single" || other.type === "image") &&
      other.options.length > 0
    ) {
      const ans = other.options.find((o) => o.id === other.answerId);
      candidate = ans?.label;
    }
    if (!candidate) continue;
    if (normalise(candidate) === normCorrect) continue;
    if (collected.some((c) => normalise(c) === normalise(candidate!))) continue;
    collected.push(candidate);
    if (collected.length >= 3) break;
  }

  const fallbacks = ["Brazil", "Canada", "Egypt", "India", "Kenya", "Norway", "Spain", "Vietnam"];
  for (const fb of fallbacks) {
    if (collected.length >= 3) break;
    if (normalise(fb) === normCorrect) continue;
    if (collected.some((c) => normalise(c) === normalise(fb))) continue;
    collected.push(fb);
  }

  return collected.slice(0, 3);
}

export function lifelineCorrectOptionId(options: Choice[], question: QuizQuestion): string {
  if (question.type === "single" || question.type === "image") {
    return question.answerId;
  }
  if (question.type === "typed") {
    const correct = normalise(question.accepted[0] ?? "");
    const match = options.find((o) => normalise(o.label) === correct);
    return match?.id ?? options[0]?.id ?? "lifeline-0";
  }
  return options[0]?.id ?? "";
}

/** Grade emoji lifeline questions (typed-first UI, optional revealed MC). */
export function gradeEmojiLifelineAnswer(
  question: QuizQuestion,
  value: AnswerValue,
  optionsRevealed: boolean,
  lifelineOptions: Choice[],
): boolean {
  if (!value || value.length === 0) return false;

  if (question.type === "single" || question.type === "image") {
    const picked = value[0];
    if (optionsRevealed && question.options.some((o) => o.id === picked)) {
      return picked === question.answerId;
    }
    const correctLabel =
      question.options.find((o) => o.id === question.answerId)?.label ?? "";
    return normalise(picked ?? "") === normalise(correctLabel);
  }

  if (question.type === "typed") {
    const picked = value[0];
    if (optionsRevealed && lifelineOptions.some((o) => o.id === picked)) {
      const correctId = lifelineCorrectOptionId(lifelineOptions, question);
      return picked === correctId;
    }
    return question.accepted.some((a) => normalise(a) === normalise(picked ?? ""));
  }

  return false;
}