import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useEffect } from "react";

import {
  parsePlayCategoryParam,
  quitPlaySession,
  rememberPlayExitOrigin,
  useRoomSessionExitGuard,
} from "@/features/play/exit";
import { useQuizSet } from "@/features/quiz";
import { RoomSyncBanner } from "@/features/rooms/components/RoomSyncBanner";
import { useMultiplayerRoom } from "../hooks/useMultiplayerRoom";
import { MultiplayerLobbyScreen } from "./MultiplayerLobbyScreen";
import { MultiplayerMatchScreen } from "./MultiplayerMatchScreen";

/** /play/multiplayer/room — lobby while waiting/ready; match shell once playing. */
export function MultiplayerRoomScreen() {
  const { room, code, category } = useSearch({ from: "/ggaming/multiplayer/room" });
  const navigate = useNavigate();
  const { syncStatus, ...roomState } = useMultiplayerRoom(room);
  const roomStatus = roomState.state?.room.status;
  const { set } = useQuizSet(roomState.state?.room.quiz_id, { allowSuspended: true });
  const resolvedCategory =
    parsePlayCategoryParam(category) ?? parsePlayCategoryParam(set?.categoryId);

  useEffect(() => {
    if (!resolvedCategory) return;
    rememberPlayExitOrigin({ categoryId: resolvedCategory, mode: "multiplayer" });
    if (resolvedCategory === category) return;
    void navigate({
      to: "/ggaming/multiplayer/room",
      search: { room, code, category: resolvedCategory },
      replace: true,
    });
  }, [category, code, navigate, resolvedCategory, room]);

  const leaveToOrigin = useCallback(async () => {
    const target = await quitPlaySession({
      mode: "multiplayer",
      persistScope: room ? `multiplayer:${room}` : "multiplayer",
      roomId: room,
      searchCategory: resolvedCategory,
      quizCategoryId: set?.categoryId,
      destination: "hub",
    });
    await navigate({ ...target, replace: true });
  }, [navigate, resolvedCategory, room, set?.categoryId]);

  useRoomSessionExitGuard({
    when:
      Boolean(room && roomState.state) &&
      (roomStatus === "waiting" || roomStatus === "ready") &&
      !roomState.loading,
    onLeaveRoom: leaveToOrigin,
    handlesNavigation: true,
  });

  const inMatch =
    roomStatus === "playing" ||
    roomStatus === "completed" ||
    (roomStatus === "cancelled" && Boolean(roomState.state?.room.started_at));

  const body =
    inMatch ? (
      <MultiplayerMatchScreen
        roomId={room}
        code={code}
        category={resolvedCategory}
        {...roomState}
      />
    ) : (
      <MultiplayerLobbyScreen
        roomId={room}
        code={code}
        category={resolvedCategory}
        onConfirmLeave={leaveToOrigin}
        {...roomState}
      />
    );

  return (
    <>
      <RoomSyncBanner status={syncStatus} />
      {body}
    </>
  );
}
