/**
 * Temporary suspension of hard / elite / cryptic geography quizzes.
 *
 * Re-enable later: run migration rollback SQL or
 * `UPDATE quizzes SET play_enabled = true, play_suspended_reason = null
 *  WHERE play_suspended_reason = 'temp_hard_elite_cryptic_2026';`
 */
export const QUIZ_PLAY_SUSPENSION_REASON = "temp_hard_elite_cryptic_2026" as const;

export type QuizPlaySuspensionInput = {
  id: string;
  title: string;
  difficulty: string;
};

/** Countries collection and comparable end-game packs (always suspended while flag is active). */
export const SUSPENDED_ADVANCED_GEO_QUIZ_IDS = [
  "q-borderline-genius",
  "q-cartographers-gauntlet",
  "q-enclave-enigma",
  "q-microstate-mastermind",
  "q-latitude-longitude-elite",
  "q-the-final-atlas",
] as const;

const ELITE_CRYPTIC_RE = /\b(elite|cryptic|cryptograph|cryptogram)\b/i;
const COORDINATE_RE = /coordinate|latitude|longitude/i;
const HARD_ADVANCED_RE = /\b(obscure|mastermind|enigma|borderline)\b/i;

function normalizedDifficulty(value: string): string {
  const d = value.trim();
  if (d === "Easy" || d === "Medium" || d === "Hard" || d === "Expert") return d;
  return d;
}

/**
 * Whether this quiz must be hidden from discovery and blocked for new play sessions.
 * Mirror logic in supabase migration `quiz_matches_play_suspension`.
 */
export function isQuizPlaySuspended(input: QuizPlaySuspensionInput): boolean {
  const id = input.id;
  const haystack = `${id} ${input.title}`;
  const diff = normalizedDifficulty(input.difficulty);

  if ((SUSPENDED_ADVANCED_GEO_QUIZ_IDS as readonly string[]).includes(id)) {
    return true;
  }

  if (diff === "Expert") return true;

  if (ELITE_CRYPTIC_RE.test(haystack)) return true;

  if ((diff === "Hard" || diff === "Expert") && COORDINATE_RE.test(haystack)) {
    return true;
  }

  if (diff === "Hard") {
    if (HARD_ADVANCED_RE.test(haystack)) return true;
    if (/gauntlet/i.test(haystack)) return true;
  }

  return false;
}

export function filterPlayablePublishedQuizzes<T extends QuizPlaySuspensionInput>(
  quizzes: readonly T[],
): T[] {
  return quizzes.filter((quiz) => !isQuizPlaySuspended(quiz));
}

export function quizPlayUnavailableMessage(): string {
  return "This quiz is temporarily unavailable. Choose another quiz from the catalogue.";
}