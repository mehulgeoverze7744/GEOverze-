import { LiveMatchStandings } from "@/features/rooms/components/LiveMatchStandings";
import { useQuizStore } from "@/stores/quizStore";
import type { PvpParticipant, PvpRoom } from "../types";

type PvpOpponentPanelProps = {
  room: PvpRoom;
  serverTime?: string;
  participants: PvpParticipant[];
  youUserId: string | undefined;
};

/** Live duel roster beside the quiz play screen. */
export function PvpOpponentPanel({
  room,
  serverTime,
  participants,
  youUserId,
}: PvpOpponentPanelProps) {
  const answered = Object.keys(useQuizStore((s) => s.answers)).length;

  return (
    <LiveMatchStandings
      mode="pvp"
      variant="sidebar"
      title="1v1 duel"
      roomCode={room.room_code}
      room={{ ...room, server_time: serverTime }}
      participants={participants}
      youUserId={youUserId}
      youAnsweredCount={answered}
    />
  );
}
