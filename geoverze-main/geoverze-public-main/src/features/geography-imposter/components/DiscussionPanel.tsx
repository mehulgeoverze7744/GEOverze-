import { MessageCircle } from "lucide-react";

import type { ImpChatMessage, ImpParticipant, ImpRoom } from "../types";
import { ImpDiscussionChat } from "./ImpDiscussionChat";
import { geosus, geosusCard } from "../geosusTheme";
import { useCountdown } from "./ImpGameHeader";

type DiscussionPanelProps = {
  room: ImpRoom;
  participants: ImpParticipant[];
  chat: ImpChatMessage[];
  myUserId: string;
};

export function DiscussionPanel({ room, participants, chat, myUserId }: DiscussionPanelProps) {
  const countdown = useCountdown(room.phase_deadline);

  return (
    <div className="flex min-h-0 max-h-[min(58dvh,32rem)] flex-col gap-3 overflow-hidden overscroll-y-contain sm:max-h-[min(68vh,40rem)] lg:max-h-none">
      {/* Timer bar */}
      <div className={geosusCard("flex shrink-0 items-center justify-between px-4 py-2.5")}>
        <div className={`flex items-center gap-2 text-[0.82rem] font-semibold ${geosus.text}`}>
          <MessageCircle className="h-4 w-4 text-[#2563EB]" strokeWidth={1.9} aria-hidden />
          Discussion — Round {room.current_round}
        </div>
        {countdown !== null && (
          <span
            className={`font-mono font-bold tabular-nums ${
              countdown <= 10 ? "text-[#DC2626]" : "text-[#16A34A]"
            }`}
          >
            {countdown}s left
          </span>
        )}
      </div>

      {/* Instructions */}
      <p className={`shrink-0 text-[0.78rem] leading-relaxed ${geosus.muted}`}>
        Discuss the clues. Who gave vague or slightly off clues? The imposter has a{" "}
        <em>related but different</em> word — spot the odd one out!
      </p>

      <ImpDiscussionChat
        className="min-h-0 flex-1"
        roomId={room.id}
        chat={chat}
        participants={participants}
        myUserId={myUserId}
      />
    </div>
  );
}
