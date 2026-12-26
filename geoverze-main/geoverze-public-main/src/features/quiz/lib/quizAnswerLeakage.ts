import type { Choice, QuestionMedia, QuizQuestion } from "../data/types";

export type AnswerLeakageCode =
  | "prompt-names-answer"
  | "clue-media-matches-answer"
  | "image-select-shows-target-flag"
  | "identify-country-as-flag-tiles"
  | "caption-names-answer";

export type AnswerLeakageIssue = {
  code: AnswerLeakageCode;
  message: string;
  severity: "error" | "review";
};

const SELECT_FLAG_RE =
  /^(?:select|choose|pick)\s+the\s+flag\s+of\s+(.+?)\.?$/i;
const WHICH_FLAG_OF_RE =
  /^which\s+of\s+these\s+is\s+the\s+flag\s+of\s+(.+?)\.?$/i;
const WHICH_FLAG_IS_RE =
  /^which\s+flag\s+is\s+(.+?)(?:'s|,?\s+not\s+.+)?\??$/i;
const IDENTIFY_COUNTRY_RE =
  /(?:which\s+country|what\s+country|which\s+nation).*(?:flies|represents|this\s+flag|shown)/i;
const FLAG_BELONGS_COUNTRY_RE =
  /this\s+flag\s+belongs\s+to\s+which\s+country/i;

function choiceById(options: Choice[], id: string): Choice | undefined {
  return options.find((o) => o.id === id);
}

function mediaFlagGlyph(media: QuestionMedia | undefined): string | null {
  if (!media || media.kind !== "flag" || !("glyph" in media) || !media.glyph) return null;
  return media.glyph;
}

function extractTargetCountryFromPrompt(prompt: string): string | null {
  const trimmed = prompt.trim();
  let m = SELECT_FLAG_RE.exec(trimmed);
  if (m?.[1]) return m[1].trim();
  m = WHICH_FLAG_OF_RE.exec(trimmed);
  if (m?.[1]) return m[1].trim();
  m = WHICH_FLAG_IS_RE.exec(trimmed);
  if (m?.[1]) return m[1].trim();
  return null;
}

function promptMentionsLabel(prompt: string, label: string): boolean {
  if (!label.trim()) return false;
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(prompt);
}

/** Detect definite or probable answer leakage for admin and CI. */
export function detectAnswerLeakage(question: QuizQuestion): AnswerLeakageIssue[] {
  const issues: AnswerLeakageIssue[] = [];
  const prompt = question.prompt.trim();
  const clueGlyph = mediaFlagGlyph(question.media);

  if (question.type === "image") {
    const target = extractTargetCountryFromPrompt(prompt);
    const correct =
      "answerId" in question ? choiceById(question.options, question.answerId) : undefined;
    if (target) {
      issues.push({
        code: "image-select-shows-target-flag",
        message: `Image-selection prompt names "${target}" but must not show that flag in the clue image.`,
        severity: "error",
      });
    }

    if (clueGlyph && correct) {
      if (correct.glyph && correct.glyph === clueGlyph) {
        issues.push({
          code: "clue-media-matches-answer",
          message: "Clue flag matches the correct answer option.",
          severity: "error",
        });
      }
      if (correct?.label && promptMentionsLabel(prompt, correct.label)) {
        issues.push({
          code: "prompt-names-answer",
          message: "Prompt names the correct answer while options still include it.",
          severity: "error",
        });
      }
    }

    const glyphOptions = question.options.filter((o) => Boolean(o.glyph));
    if (glyphOptions.length >= 2 && IDENTIFY_COUNTRY_RE.test(prompt)) {
      issues.push({
        code: "identify-country-as-flag-tiles",
        message:
          "Country-identification prompts should use text choices with one clue flag, not flag tiles.",
        severity: "error",
      });
    }

    if (clueGlyph && question.media?.kind === "flag" && question.media.caption && correct) {
      if (correct.label && question.media.caption.toLowerCase().includes(correct.label.toLowerCase())) {
        issues.push({
          code: "caption-names-answer",
          message: "Image caption names the correct answer.",
          severity: "review",
        });
      }
    }
  }

  if (question.type === "single" && clueGlyph && question.media?.kind === "flag") {
    const correct = choiceById(question.options, question.answerId);
    if (correct?.label && promptMentionsLabel(prompt, correct.label)) {
      issues.push({
        code: "prompt-names-answer",
        message: "Prompt names the correct country while its flag is shown as the clue.",
        severity: "error",
      });
    }
  }

  return issues;
}

function normalizeFlagSelectPrompt(prompt: string): string {
  const target = extractTargetCountryFromPrompt(prompt);
  if (target) return `Which flag belongs to ${target}?`;
  return prompt;
}

function stripGlyphsFromChoices(options: Choice[]): Choice[] {
  return options.map(({ glyph: _g, ...rest }) => rest);
}

/**
 * Player-safe question shape: removes clue media and normalizes prompts when
 * content would reveal the answer before submission.
 */
export function sanitizeQuestionForPlay(question: QuizQuestion): QuizQuestion {
  const prompt = question.prompt.trim();
  const clueGlyph = mediaFlagGlyph(question.media);

  if (question.type === "image") {
    const target = extractTargetCountryFromPrompt(prompt);
    const correct =
      "answerId" in question ? choiceById(question.options, question.answerId) : undefined;
    const glyphOptions = question.options.filter((o) => Boolean(o.glyph));
    const identifyWithTiles =
      glyphOptions.length >= 2 &&
      (IDENTIFY_COUNTRY_RE.test(prompt) || FLAG_BELONGS_COUNTRY_RE.test(prompt));

    const textOnlyOptions = question.options.length > 0 && question.options.every((o) => !o.glyph);

    if (identifyWithTiles && clueGlyph) {
      return {
        ...question,
        type: "single",
        options: stripGlyphsFromChoices(question.options),
        answerId: question.answerId,
      };
    }

    if (
      clueGlyph &&
      textOnlyOptions &&
      (IDENTIFY_COUNTRY_RE.test(prompt) || FLAG_BELONGS_COUNTRY_RE.test(prompt))
    ) {
      return { ...question, type: "single" };
    }

    let next: QuizQuestion = question;
    if (target || (clueGlyph && correct?.glyph && correct.glyph === clueGlyph)) {
      const { media: _m, ...rest } = question;
      next = {
        ...rest,
        prompt: target ? normalizeFlagSelectPrompt(prompt) : prompt,
      };
    }

    if (next.media?.kind === "flag" && next.type === "image") {
      const cap = next.media.caption;
      const correctOpt =
        "answerId" in next ? choiceById(next.options, next.answerId) : undefined;
      const safeCaption =
        cap && correctOpt?.label && cap.toLowerCase().includes(correctOpt.label.toLowerCase())
          ? "Study the flag colours and symbols."
          : cap;
      next = {
        ...next,
        media: { ...next.media, caption: safeCaption },
      };
    }
    return next;
  }

  return question;
}

export function hasDefiniteAnswerLeakage(question: QuizQuestion): boolean {
  return detectAnswerLeakage(question).some((i) => i.severity === "error");
}