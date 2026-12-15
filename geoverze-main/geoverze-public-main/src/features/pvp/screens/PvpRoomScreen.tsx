import { useSearch } from "@tanstack/react-router";

import { useRoomSessionExitGuard } from "@/features/play/exit";
import { RoomSyncBanner } from "@/features/rooms/components/RoomSyncBanner";
import { leavePvpRoom } from "../data/pvpRoomApi";
import { usePvpRoom } from "../hooks/usePvpRoom";
import { PvpLobbyScreen } from "./PvpLobbyScreen";
import { PvpMatchScreen } from "./PvpMatchScreen";

/** /play/pvp/room — lobby while waiting/ready; match shell once playing. */
export function PvpRoomScreen() {
  const { room, code } = useSearch({ from: "/play/pvp/room" });
  const { syncStatus, ...roomState } = usePvpRoom(room);
  const roomStatus = roomState.state?.room.status;
  useRoomSessionExitGuard({
    when:
      Boolean(room && roomState.state) &&
      (roomStatus === "waiting" || roomStatus === "ready") &&
      !roomState.loading,
    onLeaveRoom: async () => {
      if (room) await leavePvpRoom(room);
    },
  });

  const body =
    roomState.state?.room.status === "playing" || roomState.state?.room.status === "completed" ? (
      <PvpMatchScreen roomId={room} code={code} {...roomState} />
    ) : (
      <PvpLobbyScreen roomId={room} code={code} {...roomState} />
    );

  return (
    <>
      <RoomSyncBanner status={syncStatus} />
      {body}
    </>
  );
}
