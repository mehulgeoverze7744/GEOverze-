import { leaveMultiplayerRoom } from "@/features/multiplayer/data/multiplayerRoomApi";
import { leavePvpRoom } from "@/features/pvp/data/pvpRoomApi";
import { clearQuizRun } from "@/features/quiz/lib/quizRunPersist";
import { resetQuizRun } from "@/stores/quizStore";
import { toast } from "sonner";

import {
  clearPlayExitOrigin,
  rememberPlayExitOrigin,
  resolvePlayExitCategory,
  resolvePlayExitTarget,
  type PlayExitMode,
  type PlayExitTarget,
} from "./playExitOrigin";

function isBenignLeaveError(message: string): boolean {
  return /not a participant/i.test(message) || /already.?left/i.test(message) || /room not found/i.test(message);
}

async function leaveRoom(mode: PlayExitMode, roomId: string | undefined): Promise<void> {
  if (!roomId) return;
  try {
    if (mode === "pvp") await leavePvpRoom(roomId);
    else if (mode === "multiplayer") await leaveMultiplayerRoom(roomId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (isBenignLeaveError(message)) return;
    throw err instanceof Error ? err : new Error("Could not leave the session");
  }
}

/** Terminate local quiz state, leave the room if any, and return the category destination. */
export async function quitPlaySession(input: {
  mode: PlayExitMode;
  persistScope: string;
  roomId?: string;
  searchCategory?: string | null;
  quizCategoryId?: string | null;
}): Promise<PlayExitTarget> {
  const categoryId = resolvePlayExitCategory({
    searchCategory: input.searchCategory,
    quizCategoryId: input.quizCategoryId,
    mode: input.mode,
  });
  if (categoryId) rememberPlayExitOrigin({ categoryId, mode: input.mode });

  resetQuizRun();
  clearQuizRun(input.persistScope);

  try {
    await leaveRoom(input.mode, input.roomId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not close the remote session";
    toast.error(`${message}. Leaving this device anyway.`);
  }

  const target = resolvePlayExitTarget({ mode: input.mode, categoryId });
  if (categoryId) rememberPlayExitOrigin({ categoryId, mode: input.mode });
  else clearPlayExitOrigin();
  return target;
}
