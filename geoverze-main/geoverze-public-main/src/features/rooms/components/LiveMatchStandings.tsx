import { useEffect, useRef, useState } from "react";
import { Swords, Users, Wifi } from "lucide-react";

import { ParticipantAvatar } from "@/features/matchmaking/components/RoomPlayerAvatar";
import { MetaChip } from "@/features/play/components/Badges";
import { selectUser, useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";
import {
  type LiveMatchMode,
  type LiveMatchParticipant,
  type LiveMatchPhase,
  type LiveMatchRoomLike,
  type LiveParticipantStatus,
  deriveLiveParticipantStatus,
  formatMatchDuration,
  liveStatusLabel,
  matchPhaseLabel,
  parseTimestampMs,
  summarizeLiveMatch,
} from "../lib/liveMatchStatus";
import "../styles/live-match-standings.css";

type LiveMatchStandingsProps = {
  mode: LiveMatchMode;
  title: string;
  roomCode?: string | undefined;
  room: LiveMatchRoomLike;
  participants: LiveMatchParticipant[];
  youUserId: string | undefined;
  youAnsweredCount?: number;
  variant?: "page" | "sidebar";
  waitingMessage?: string;
  youScore?: number | null;
  youCorrect?: number | null;
  youTotal?: number | null;
};

function statusTone(status: LiveParticipantStatus): "muted" | "bronze" {
  return status === "finished" ? "bronze" : "muted";
}

function useJustFinishedIds(participants: LiveMatchParticipant[]) {
  const previousRef = useRef<Set<string>>(new Set());
  const [justFinished, setJustFinished] = useState<Set<string>>(new Set());

  useEffect(() => {
    const next = new Set(
      participants.filter((participant) => Boolean(participant.submitted_at)).map((p) => p.user_id),
    );
    const added = [...next].filter((id) => !previousRef.current.has(id));
    previousRef.current = next;
    if (added.length === 0) return;
    setJustFinished(new Set(added));
    const timer = window.setTimeout(() => setJustFinished(new Set()), 1400);
    return () => window.clearTimeout(timer);
  }, [participants]);

  return justFinished;
}

function phaseBadge(phase: LiveMatchPhase): string {
  if (phase === "completed") return "Completed";
  if (phase === "cancelled") return "Match ended";
  if (phase === "results_pending") return "In progress";
  if (phase === "waiting") return "Waiting";
  return "In progress";
}

/** Shared live roster for PvP and Multiplayer while a match is still open. */
export function LiveMatchStandings({
  mode,
  title,
  roomCode,
  room,
  participants,
  youUserId,
  youAnsweredCount,
  variant = "page",
  waitingMessage,
  youScore,
  youCorrect,
  youTotal,
}: LiveMatchStandingsProps) {
  const user = useAuthStore(selectUser);
  const serverNow = parseTimestampMs(room.server_time) ?? Date.now();
  const summary = summarizeLiveMatch(room, participants, serverNow);
  const justFinished = useJustFinishedIds(participants);
  const required = Math.max(summary.totalPlayers, 1);
  const progress = Math.min(100, Math.round((summary.finishedCount / required) * 100));
  const Icon = mode === "pvp" ? Swords : Users;
  const isPage = variant === "page";
  const pageTitle =
    summary.phase === "cancelled"
      ? "Match ended"
      : summary.phase === "completed"
        ? "Match complete"
        : "You're done! Waiting for the other players to finish.";

  return (
    <section
      className={cn("game-surface rounded-2xl", isPage ? "mx-auto max-w-lg p-7 sm:p-8" : "p-5")}
      aria-label={mode === "pvp" ? "Duel standings" : "Match standings"}
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-bronze/30 bg-bronze/10 text-bronze-glow">
          <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-foreground/45">
            {mode === "pvp" ? "PvP" : "Multiplayer"}
            {roomCode ? ` · Room ${roomCode}` : ""}
          </p>
          <h2 className={cn("mt-1 font-semibold text-foreground", isPage ? "text-xl" : "text-[0.9rem]")}>
            {isPage ? pageTitle : title}
          </h2>
          {isPage ? (
            <p className="mt-1 truncate text-[0.82rem] text-foreground/55">{title}</p>
          ) : (
            <p className="mt-0.5 flex items-center gap-1.5 text-[0.7rem] text-foreground/50">
              <Wifi className="h-3 w-3" strokeWidth={1.8} aria-hidden />
              Live
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <MetaChip tone={summary.phase === "completed" ? "bronze" : "muted"}>
          {phaseBadge(summary.phase)}
        </MetaChip>
        <MetaChip>
          {summary.finishedCount}/{summary.totalPlayers} finished
        </MetaChip>
        {summary.playingCount > 0 ? <MetaChip>{summary.playingCount} playing</MetaChip> : null}
        {summary.disconnectedCount > 0 ? (
          <MetaChip>{summary.disconnectedCount} disconnected</MetaChip>
        ) : null}
      </div>

      <div className="live-match-progress mt-4" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="live-match-progress__fill" style={{ width: `${progress}%` }} />
      </div>

      {isPage ? (
        <p className="mt-3 text-[0.82rem] leading-relaxed text-foreground/58">
          {waitingMessage ??
            (summary.phase === "cancelled"
              ? "This match ended because a player left."
              : `${matchPhaseLabel(summary.phase)}. Rankings publish only after every required player finishes.`)}
        </p>
      ) : null}

      {isPage && youScore != null ? (
        <p className="mt-3 text-[0.85rem] text-foreground/55">
          Your score: <span className="font-semibold text-foreground">{youScore}</span>
          {youCorrect != null && youTotal != null ? ` (${youCorrect}/${youTotal} correct)` : ""}
        </p>
      ) : null}

      <ul className={cn("space-y-2", isPage ? "mt-6" : "mt-4 max-h-72 overflow-y-auto")}>
        {participants.map((participant) => {
          const isYou = participant.user_id === youUserId;
          const status = deriveLiveParticipantStatus(participant, serverNow);
          const statusLabel =
            isYou && status === "playing" && youAnsweredCount != null
              ? `${youAnsweredCount} answered`
              : liveStatusLabel(status);
          const showScore = participant.score != null;

          return (
            <li
              key={participant.id}
              className={cn(
                "lp-card-soft flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[0.8rem]",
                justFinished.has(participant.user_id) && "live-match-row--just-finished",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <ParticipantAvatar
                  participant={participant}
                  you={isYou}
                  selfAvatar={{ avatarId: user?.avatarId, avatarUrl: user?.avatarUrl }}
                  size={isPage ? 40 : 32}
                  alt=""
                />
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block truncate",
                      isYou ? "font-semibold text-bronze-glow" : "text-foreground/70",
                    )}
                  >
                    {participant.display_name || participant.username}
                    {isYou ? " (you)" : ""}
                  </span>
                  {showScore ? (
                    <span className="mt-0.5 block text-[0.7rem] tabular-nums text-foreground/45">
                      {participant.score}
                      {participant.correct != null && participant.total != null
                        ? ` · ${participant.correct}/${participant.total}`
                        : ""}
                      {participant.duration_ms != null
                        ? ` · ${formatMatchDuration(participant.duration_ms)}`
                        : ""}
                    </span>
                  ) : null}
                </span>
              </span>
              <MetaChip tone={statusTone(status)}>{statusLabel}</MetaChip>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
