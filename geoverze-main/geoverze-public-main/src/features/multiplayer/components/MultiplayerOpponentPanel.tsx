import { LiveMatchStandings } from "@/features/rooms/components/LiveMatchStandings";
import { useQuizStore } from "@/stores/quizStore";
import type { MultiplayerParticipant, MultiplayerRoom } from "../types";

type MultiplayerOpponentPanelProps = {
  room: MultiplayerRoom;
  serverTime?: string;
  participants: MultiplayerParticipant[];
  youUserId: string | undefined;
};

/** Live multiplayer roster beside the quiz play screen. */
export function MultiplayerOpponentPanel({
  room,
  serverTime,
  participants,
  youUserId,
}: MultiplayerOpponentPanelProps) {
  const answered = Object.keys(useQuizStore((s) => s.answers)).length;

  return (
    <LiveMatchStandings
      mode="multiplayer"
      variant="sidebar"
      title="Multiplayer room"
      roomCode={room.room_code}
      room={{ ...room, server_time: serverTime }}
      participants={participants}
      youUserId={youUserId}
      youAnsweredCount={answered}
    />
  );
}
