import { ArrowLeft, Check, Crown, Loader2, Shield, Trophy, UserX } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { GeoButton } from "@/components/shared";
import { cn } from "@/lib/utils";

import type { ImpParticipant, ImpReveal, ImpRoomState, ImpVoteStatusReveal } from "../types";

type ResultsOverlayProps = {
  roomState: ImpRoomState;
  reveal: ImpReveal;
  voteStatus: ImpVoteStatusReveal;
  myUserId: string;
  isHost: boolean;
  onRestart: () => Promise<void>;
};

const card = "rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm";
const sectionLabel = "text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#666666]";

export function ResultsOverlay({
  roomState,
  reveal,
  voteStatus,
  myUserId,
  isHost,
  onRestart,
}: ResultsOverlayProps) {
  const navigate = useNavigate();
  const { participants } = roomState;
  const [restarting, setRestarting] = useState(false);

  const getName = (uid: string) =>
    participants.find((p) => p.user_id === uid)?.display_name ?? "Unknown";

  const handleRestart = async () => {
    setRestarting(true);
    try {
      await onRestart();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not restart");
    } finally {
      setRestarting(false);
    }
  };

  const myScore = reveal.scores.find((s) => s.user_id === myUserId);
  const isImposter = myScore?.role === "imposter";
  const iCaught = reveal.imposter_caught;

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#F5F6F7] px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-lg space-y-5 sm:space-y-6">
        {/* Outcome banner */}
        <div
          className={cn(
            "rounded-2xl border p-6 text-center shadow-sm",
            iCaught ? "border-[#16A34A]/25 bg-[#F0FDF4]" : "border-[#DC2626]/20 bg-[#FEF2F2]",
          )}
        >
          <div
            className={cn(
              "mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full",
              iCaught ? "bg-[#16A34A]/15" : "bg-[#DC2626]/12",
            )}
          >
            {iCaught ? (
              <Shield className="h-8 w-8 text-[#16A34A]" strokeWidth={1.6} aria-hidden />
            ) : (
              <UserX className="h-8 w-8 text-[#DC2626]" strokeWidth={1.6} aria-hidden />
            )}
          </div>
          <h1
            className={cn(
              "text-2xl font-bold tracking-tight text-[#171717]",
              iCaught ? "text-[#15803D]" : "text-[#DC2626]",
            )}
          >
            {iCaught ? "Imposter Caught!" : "Imposter Escaped!"}
          </h1>
          <p className="mt-2 text-[0.88rem] leading-relaxed text-[#666666]">
            {iCaught
              ? `The room correctly identified ${getName(reveal.imposter_user_id)} as the imposter.`
              : `${getName(reveal.imposter_user_id)} successfully blended in and escaped detection.`}
          </p>

          {/* Personal outcome */}
          {myScore && (
            <div
              className={cn(
                "mt-4 rounded-xl border px-4 py-3 text-left text-sm sm:text-center",
                isImposter && !iCaught
                  ? "border-[#E5E7EB] bg-white text-[#171717]"
                  : isImposter && iCaught
                    ? "border-[#E5E7EB] bg-white text-[#666666]"
                    : myScore.vote_correct
                      ? "border-[#16A34A]/30 bg-[#F0FDF4] text-[#171717]"
                      : "border-[#E5E7EB] bg-white text-[#666666]",
              )}
            >
              {isImposter && !iCaught ? (
                <p>
                  You escaped! <span className="font-semibold text-[#16A34A]">+100 points</span>
                </p>
              ) : isImposter && iCaught ? (
                <p>You were caught. Better luck next time!</p>
              ) : myScore.vote_correct ? (
                <p className="flex flex-wrap items-center justify-center gap-2">
                  <Check
                    className="h-4 w-4 shrink-0 text-[#16A34A]"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  <span>
                    You voted correctly!{" "}
                    <span className="font-semibold text-[#16A34A]">+100 points</span>
                  </span>
                </p>
              ) : (
                <p>Wrong vote. No points this round.</p>
              )}
            </div>
          )}
        </div>

        {/* Word reveal */}
        <div className={card}>
          <h2 className={cn(sectionLabel, "mb-4")}>The Secret Words</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] p-4 text-center">
              <p className={cn(sectionLabel, "text-[#16A34A]")}>Actual word</p>
              <p className="mt-2 text-[1.15rem] font-bold text-[#171717]">{reveal.actual_word}</p>
            </div>
            <div className="rounded-xl border border-[#DC2626]/25 bg-[#FEF2F2] p-4 text-center">
              <p className={cn(sectionLabel, "text-[#DC2626]")}>Imposter&apos;s word</p>
              <p className="mt-2 text-[1.15rem] font-bold text-[#171717]">{reveal.imposter_word}</p>
            </div>
          </div>
        </div>

        {/* Vote distribution */}
        {Object.keys(voteStatus.distribution).length > 0 && (
          <div className={card}>
            <h2 className={cn(sectionLabel, "mb-4")}>Final Votes</h2>
            <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-xl border border-[#E5E7EB]">
              {participants
                .filter((p) => !p.is_excluded)
                .sort((a, b) => {
                  const va = voteStatus.distribution[a.user_id] ?? 0;
                  const vb = voteStatus.distribution[b.user_id] ?? 0;
                  return vb - va;
                })
                .map((p) => {
                  const votes = voteStatus.distribution[p.user_id] ?? 0;
                  const isImp = p.user_id === reveal.imposter_user_id;
                  const youVotedFor = voteStatus.you_voted_for === p.user_id;
                  return (
                    <li
                      key={p.user_id}
                      className={cn("flex items-center gap-3 px-4 py-3", isImp && "bg-[#FEF2F2]")}
                    >
                      <span className="flex-1 text-[0.88rem] font-medium text-[#171717]">
                        {p.display_name}
                        {isImp && (
                          <span className="ml-2 text-[0.68rem] font-semibold uppercase tracking-wide text-[#DC2626]">
                            imposter
                          </span>
                        )}
                        {youVotedFor && (
                          <span className="ml-2 text-[0.72rem] font-normal text-[#666666]">
                            (your vote)
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-[0.84rem] font-semibold text-[#666666]">
                        {votes} vote{votes !== 1 ? "s" : ""}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </div>
        )}

        {/* Leaderboard */}
        <div className={card}>
          <h2
            className={cn(
              sectionLabel,
              "mb-4 flex items-center gap-2 text-[#2563EB] [&_svg]:text-[#2563EB]",
            )}
          >
            <Trophy className="h-4 w-4 shrink-0" aria-hidden />
            Scores
          </h2>
          <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-xl border border-[#E5E7EB]">
            {reveal.scores.map((s, i) => {
              const isMe = s.user_id === myUserId;
              return (
                <li
                  key={s.user_id}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 transition-colors",
                    isMe && "bg-[#F5F6F7]",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center text-[0.78rem] font-bold",
                      i === 0 ? "text-[#2563EB]" : "text-[#666666]",
                    )}
                  >
                    {i === 0 ? <Crown className="h-4 w-4" aria-hidden /> : i + 1}
                  </span>
                  <span className="flex-1 text-[0.88rem] font-medium text-[#171717]">
                    {getName(s.user_id)}
                    {isMe && (
                      <span className="ml-1.5 text-[0.72rem] font-normal text-[#666666]">
                        (you)
                      </span>
                    )}
                    {s.role === "imposter" && (
                      <span className="ml-2 text-[0.68rem] font-semibold uppercase tracking-wide text-[#DC2626]">
                        imposter
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[0.88rem] font-semibold text-[#171717]">
                    {s.total_points} pts
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:flex-row">
          {isHost && (
            <GeoButton
              variant="solid"
              size="lg"
              className="flex-1"
              onClick={() => void handleRestart()}
              disabled={restarting}
            >
              {restarting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : "Play Again"}
            </GeoButton>
          )}
          <GeoButton
            variant="outline"
            size="lg"
            className={cn(
              "flex-1 border-[#E5E7EB] bg-white text-[#171717] hover:bg-[#F5F6F7]",
              !isHost && "w-full",
            )}
            onClick={() => void navigate({ to: "/ggaming" })}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.9} aria-hidden />
            Let&apos;s Play
          </GeoButton>
        </div>
      </div>
    </div>
  );
}
