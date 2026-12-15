import { Check, Loader2, Vote } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { GeoButton } from "@/components/shared";
import { ParticipantAvatar } from "@/features/matchmaking/components/RoomPlayerAvatar";
import { selectUser, useAuthStore } from "@/stores/authStore";
import { submitImpVote } from "../data/impRoomApi";
import type { ImpParticipant, ImpRoom, ImpRoomState, ImpVoteStatusActive } from "../types";
import { geosus } from "../geosusTheme";
import { useCountdown } from "./ImpGameHeader";

type VotingPanelProps = {
  roomState: ImpRoomState;
  myUserId: string;
  voteStatus: ImpVoteStatusActive;
  onStateUpdate: (s: ImpRoomState) => void;
};

export function VotingPanel({ roomState, myUserId, voteStatus, onStateUpdate }: VotingPanelProps) {
  const user = useAuthStore(selectUser);
  const { room, participants } = roomState;
  const [selected, setSelected] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const countdown = useCountdown(room.phase_deadline);

  const hasVoted = voteStatus.you_have_voted;

  const submitVote = async () => {
    if (!selected || submitting || hasVoted) return;
    setSubmitting(true);
    try {
      const next = await submitImpVote(room.id, selected);
      onStateUpdate(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit vote");
    } finally {
      setSubmitting(false);
    }
  };

  const eligiblePlayers = participants.filter((p) => !p.is_excluded && p.user_id !== myUserId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`flex items-center gap-2 text-[0.95rem] font-semibold ${geosus.text}`}>
            <Vote className="h-4 w-4 text-[#2563EB]" strokeWidth={1.9} aria-hidden />
            Vote for the Imposter
          </h2>
          <p className={`mt-1 text-[0.78rem] ${geosus.muted}`}>
            {voteStatus.voted_count} / {voteStatus.eligible_count} players have voted
          </p>
        </div>
        {countdown !== null && (
          <span
            className={`font-mono font-bold tabular-nums text-lg ${
              countdown <= 10 ? "text-[#DC2626]" : "text-amber-600"
            }`}
          >
            {countdown}s
          </span>
        )}
      </div>

      {hasVoted ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] px-4 py-3 text-[0.84rem] text-[#16A34A]">
          <Check className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
          Your vote has been cast. Waiting for others…
        </div>
      ) : (
        <p className={`text-[0.82rem] leading-relaxed ${geosus.muted}`}>
          Based on all the clues, who do you think is the <strong>imposter</strong>? They had a
          different but related word and tried to blend in.
        </p>
      )}

      {/* Player cards */}
      <div className="grid gap-2 sm:grid-cols-2">
        {eligiblePlayers.map((p) => {
          const isSelected = selected === p.user_id;
          return (
            <button
              key={p.user_id}
              type="button"
              disabled={hasVoted || submitting}
              onClick={() => setSelected(isSelected ? null : p.user_id)}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all disabled:cursor-default ${
                isSelected
                  ? geosus.selectActive + " text-[#171717]"
                  : geosus.selectIdle
              } ${hasVoted ? "opacity-50" : ""}`}
            >
              <ParticipantAvatar
                participant={p}
                you={p.user_id === myUserId}
                selfAvatar={{ avatarId: user?.avatarId, avatarUrl: user?.avatarUrl }}
                size={32}
                alt=""
              />
              <span className={`text-[0.84rem] font-medium ${geosus.text}`}>{p.display_name}</span>
              {isSelected && (
                <Check
                  className="ml-auto h-4 w-4 shrink-0 text-[#2563EB]"
                  strokeWidth={2}
                  aria-hidden
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Confirm button */}
      {!hasVoted && (
        <GeoButton
          variant="solid"
          size="lg"
          className="w-full"
          disabled={!selected || submitting}
          onClick={() => void submitVote()}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : selected ? (
            `Vote for ${participants.find((p) => p.user_id === selected)?.display_name}`
          ) : (
            "Select a player to vote"
          )}
        </GeoButton>
      )}
    </div>
  );
}
