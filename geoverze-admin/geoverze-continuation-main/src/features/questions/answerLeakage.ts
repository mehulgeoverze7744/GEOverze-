import type { Tables } from "@/lib/supabase/database.types";
import type { QuestionRecord } from "@/features/questions/types";

type QuestionRow = Tables<"quiz_questions">;

/** Minimal runtime shape for the shared leakage rules (mirrors public quiz engine). */
type QuizQuestionLike = {
  type: QuestionRow["type"];
  prompt: string;
  media?: { kind: string; glyph?: string; caption?: string } | null;
  options?: Array<{ id: string; label: string; glyph?: string }>;
  answerId?: string | null;
};

const SELECT_FLAG_RE =
  /^(?:select|choose|pick)\s+the\s+flag\s+of\s+(.+?)\.?$/i;
const WHICH_FLAG_OF_RE =
  /^which\s+of\s+these\s+is\s+the\s+flag\s+of\s+(.+?)\.?$/i;
const IDENTIFY_COUNTRY_RE =
  /(?:which\s+country|what\s+country).*(?:flies|represents|this\s+flag|shown)/i;
const FLAG_BELONGS_COUNTRY_RE =
  /this\s+flag\s+belongs\s+to\s+which\s+country/i;

function extractTarget(prompt: string): string | null {
  let m = SELECT_FLAG_RE.exec(prompt.trim());
  if (m?.[1]) return m[1].trim();
  m = WHICH_FLAG_OF_RE.exec(prompt.trim());
  return m?.[1]?.trim() ?? null;
}

export function leakageIssuesForRow(row: QuestionRow): string[] {
  const q: QuizQuestionLike = {
    type: row.type,
    prompt: row.prompt,
    media: (row.media as QuizQuestionLike["media"]) ?? null,
    options: (row.options as QuizQuestionLike["options"]) ?? [],
    answerId: row.answer_id,
  };
  return leakageIssuesForQuestionLike(q);
}

export function leakageIssuesForQuestionRecord(question: QuestionRecord): string[] {
  const preserved = question.preservedDbFields;
  if (preserved?.type) {
    const row = {
      type: preserved.type,
      prompt: question.prompt,
      media: preserved.media,
      options: preserved.options,
      answer_id: preserved.answer_id ?? null,
    } as QuestionRow;
    return leakageIssuesForRow(row);
  }

  if (question.type === "Image Based" && question.mediaLabel.trim()) {
    const target = extractTarget(question.prompt);
    if (target) {
      return [
        `Image-selection prompt names "${target}" — remove clue media and use "Which flag belongs to ${target}?".`,
      ];
    }
  }

  return [];
}

function leakageIssuesForQuestionLike(q: QuizQuestionLike): string[] {
  const issues: string[] = [];
  const prompt = q.prompt.trim();
  const target = extractTarget(prompt);
  const clueGlyph =
    q.media?.kind === "flag" && q.media.glyph ? q.media.glyph : null;
  const options = q.options ?? [];
  const correct = options.find((o) => o.id === q.answerId);

  if (q.type === "image") {
    if (target) {
      issues.push(
        `Prompt asks to select "${target}" but must not show that flag in the clue image.`,
      );
    }
    if (clueGlyph && correct?.glyph && clueGlyph === correct.glyph) {
      issues.push("Clue flag matches the correct answer tile.");
    }
    const glyphCount = options.filter((o) => o.glyph).length;
    if (
      glyphCount >= 2 &&
      (IDENTIFY_COUNTRY_RE.test(prompt) || FLAG_BELONGS_COUNTRY_RE.test(prompt))
    ) {
      issues.push("Use a single clue flag with text country options, not flag tiles.");
    }
  }

  return issues;
}