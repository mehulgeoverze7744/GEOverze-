import { supabase } from "@/lib/supabase/client";

export type ActivateEmojiLifelineResult = {
  activated: boolean;
  already_activated?: boolean;
  insufficient_credits?: boolean;
  new_balance: number;
  credits_spent: number;
};

export async function activateEmojiQuizLifeline(input: {
  attemptId: string;
  quizId: string;
  questionId: string;
}): Promise<ActivateEmojiLifelineResult> {
  const { data, error } = await supabase.rpc("activate_emoji_quiz_lifeline", {
    p_attempt_id: input.attemptId,
    p_quiz_id: input.quizId,
    p_question_id: input.questionId,
  });

  if (error) {
    throw new Error(error.message);
  }

  const row = data as Record<string, unknown>;
  return {
    activated: Boolean(row.activated),
    already_activated: row.already_activated === true,
    insufficient_credits: row.insufficient_credits === true,
    new_balance: typeof row.new_balance === "number" ? row.new_balance : Number(row.new_balance ?? 0),
    credits_spent: typeof row.credits_spent === "number" ? row.credits_spent : Number(row.credits_spent ?? 0),
  };
}