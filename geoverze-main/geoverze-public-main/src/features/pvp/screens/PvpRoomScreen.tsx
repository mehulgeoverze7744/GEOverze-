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
import { usePvpRoom } from "../hooks/usePvpRoom";
import { PvpLobbyScreen } from "./PvpLobbyScreen";
import { PvpMatchScreen } from "./PvpMatchScreen";

/** /play/pvp/room — lobby while waiting/ready; match shell once playing. */
export function PvpRoomScreen() {
  const { room, code, category } = useSearch({ from: "/ggaming/pvp/room" });
  const navigate = useNavigate();
  const { syncStatus, ...roomState } = usePvpRoom(room);
  const roomStatus = roomState.state?.room.status;
  const { set } = useQuizSet(roomState.state?.room.quiz_id, { allowSuspended: true });
  const resolvedCategory =
    parsePlayCategoryParam(category) ?? parsePlayCategoryParam(set?.categoryId);

  useEffect(() => {
    if (!resolvedCategory) return;
    rememberPlayExitOrigin({ categoryId: resolvedCategory, mode: "pvp" });
    if (resolvedCategory === category) return;
    void navigate({
      to: "/ggaming/pvp/room",
      search: { room, code, category: resolvedCategory },
      replace: true,
    });
  }, [category, code, navigate, resolvedCategory, room]);

  const leaveToOrigin = useCallback(async () => {
    const target = await quitPlaySession({
      mode: "pvp",
      persistScope: room ? `pvp:${room}` : "pvp",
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
      <PvpMatchScreen roomId={room} code={code} category={resolvedCategory} {...roomState} />
    ) : (
      <PvpLobbyScreen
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
