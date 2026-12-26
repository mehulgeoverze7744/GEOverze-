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

function lifelineRpcArgs(input: {
  attemptId: string;
  quizId: string;
  questionId: string;
  playMode?: "solo" | "pvp" | "multiplayer" | "practice";
  includePlayMode: boolean;
}) {
  const args: {
    p_attempt_id: string;
    p_quiz_id: string;
    p_question_id: string;
    p_play_mode?: string;
  } = {
    p_attempt_id: input.attemptId,
    p_quiz_id: input.quizId,
    p_question_id: input.questionId,
  };
  if (input.includePlayMode && input.playMode) {
    args.p_play_mode = input.playMode;
  }
  return args;
}

export async function activateEmojiQuizLifeline(input: {
  attemptId: string;
  quizId: string;
  questionId: string;
  playMode?: "solo" | "pvp" | "multiplayer" | "practice";
}): Promise<ActivateEmojiLifelineResult> {
  let { data, error } = await supabase.rpc(
    "activate_emoji_quiz_lifeline",
    lifelineRpcArgs({ ...input, includePlayMode: true }),
  );

  if (error?.code === "PGRST202" && input.playMode) {
    ({ data, error } = await supabase.rpc(
      "activate_emoji_quiz_lifeline",
      lifelineRpcArgs({ ...input, includePlayMode: false }),
    ));
  }

  if (error) {
    console.error("[quiz-lifeline] activate_emoji_quiz_lifeline failed", {
      code: error.code,
      message: error.message,
      quizId: input.quizId,
      questionId: input.questionId,
    });
    throw new Error(emojiLifelineErrorMessage(error));
  }

  return parseActivateEmojiLifelineResult(data);
}
