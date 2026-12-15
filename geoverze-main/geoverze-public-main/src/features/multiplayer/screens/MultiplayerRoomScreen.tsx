import { useSearch } from "@tanstack/react-router";

import { useRoomSessionExitGuard } from "@/features/play/exit";
import { RoomSyncBanner } from "@/features/rooms/components/RoomSyncBanner";
import { leaveMultiplayerRoom } from "../data/multiplayerRoomApi";
import { useMultiplayerRoom } from "../hooks/useMultiplayerRoom";
import { MultiplayerLobbyScreen } from "./MultiplayerLobbyScreen";
import { MultiplayerMatchScreen } from "./MultiplayerMatchScreen";

/** /play/multiplayer/room — lobby while waiting/ready; match shell once playing. */
export function MultiplayerRoomScreen() {
  const { room, code } = useSearch({ from: "/play/multiplayer/room" });
  const { syncStatus, ...roomState } = useMultiplayerRoom(room);
  const roomStatus = roomState.state?.room.status;
  useRoomSessionExitGuard({
    when:
      Boolean(room && roomState.state) &&
      (roomStatus === "waiting" || roomStatus === "ready") &&
      !roomState.loading,
    onLeaveRoom: async () => {
      if (room) await leaveMultiplayerRoom(room);
    },
  });

  const body =
    roomState.state?.room.status === "playing" || roomState.state?.room.status === "completed" ? (
      <MultiplayerMatchScreen roomId={room} code={code} {...roomState} />
    ) : (
      <MultiplayerLobbyScreen roomId={room} code={code} {...roomState} />
    );

  return (
    <>
      <RoomSyncBanner status={syncStatus} />
      {body}
    </>
  );
}
