import type { Choice } from "./types";

export type ActivateEmojiLifelineResult = {
  activated: boolean;
  already_activated?: boolean;
  insufficient_credits?: boolean;
  new_balance: number;
  credits_spent: number;
  options: Choice[] | null;
};

export function parseLifelineChoices(
  raw: unknown,
  opts?: { minCount?: number },
): Choice[] | null {
  const minCount = opts?.minCount ?? 2;
  if (!Array.isArray(raw)) return null;
  const parsed: Choice[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== "string" || typeof rec.label !== "string") continue;
    parsed.push({
      id: rec.id,
      label: rec.label,
      ...(typeof rec.art === "string" ? { art: rec.art } : {}),
      ...(typeof rec.glyph === "string" ? { glyph: rec.glyph } : {}),
      ...(typeof rec.hint === "string" ? { hint: rec.hint } : {}),
    });
  }
  return parsed.length >= minCount ? parsed : null;
}

export function parseActivateEmojiLifelineResult(data: unknown): ActivateEmojiLifelineResult {
  const row =
    data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  return {
    activated: Boolean(row.activated),
    already_activated: row.already_activated === true,
    insufficient_credits: row.insufficient_credits === true,
    new_balance: typeof row.new_balance === "number" ? row.new_balance : Number(row.new_balance ?? 0),
    credits_spent: typeof row.credits_spent === "number" ? row.credits_spent : Number(row.credits_spent ?? 0),
    options: parseLifelineChoices(row.options),
  };
}

export function emojiLifelineErrorMessage(error: { message?: string; code?: string }): string {
  const msg = error.message ?? "";
  if (error.code === "PGRST202" || /schema cache/i.test(msg) || /could not find the function/i.test(msg)) {
    return "Lifeline is temporarily unavailable. Please try again in a moment.";
  }
  if (/Authentication required/i.test(msg) || error.code === "PGRST301") {
    return "Sign in to use Smart Lifeline.";
  }
  if (/guided questions/i.test(msg)) {
    return "Answer options are already included on this question.";
  }
  if (/Question not found/i.test(msg) || /Lifeline is not available for this question/i.test(msg)) {
    return "This question is not available for a lifeline.";
  }
  if (/Quiz does not match this attempt/i.test(msg) || /Quiz attempt not found/i.test(msg) || /Quiz not found/i.test(msg)) {
    return "This quiz attempt is not valid.";
  }
  if (/only available for Emoji Fun/i.test(msg)) {
    return "Lifeline is only available for Emoji Fun quizzes.";
  }
  if (/insufficient credit/i.test(msg)) {
    return "You don't have enough credits to use this lifeline.";
  }
  return msg || "Could not activate lifeline.";
}
