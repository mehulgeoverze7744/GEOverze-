import { supabase } from "@/lib/supabase/client";
import {
  emojiLifelineErrorMessage,
  parseActivateEmojiLifelineResult,
  type ActivateEmojiLifelineResult,
} from "./activateEmojiLifelineParse";

export type { ActivateEmojiLifelineResult } from "./activateEmojiLifelineParse";
export {
  emojiLifelineErrorMessage,
  parseActivateEmojiLifelineResult,
  parseLifelineChoices,
} from "./activateEmojiLifelineParse";

export async function activateEmojiQuizLifeline(input: {
  attemptId: string;
  quizId: string;
  questionId: string;
  playMode?: "solo" | "pvp" | "multiplayer" | "practice";
}): Promise<ActivateEmojiLifelineResult> {
  const { data, error } = await supabase.rpc("activate_emoji_quiz_lifeline", {
    p_attempt_id: input.attemptId,
    p_quiz_id: input.quizId,
    p_question_id: input.questionId,
    ...(input.playMode ? { p_play_mode: input.playMode } : {}),
  });

  if (error) {
    throw new Error(emojiLifelineErrorMessage(error));
  }

  return parseActivateEmojiLifelineResult(data);
}
