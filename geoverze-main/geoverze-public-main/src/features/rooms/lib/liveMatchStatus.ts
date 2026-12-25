/** Shared live match lifecycle for PvP and Multiplayer rooms. */

export const PVP_DISCONNECT_GRACE_MS = 25_000;

export type LiveMatchMode = "pvp" | "multiplayer";

export type LiveMatchPhase =
  | "waiting"
  | "in_progress"
  | "results_pending"
  | "completed"
  | "cancelled";

export type LiveParticipantStatus = "playing" | "finished" | "disconnected" | "left";

export type LiveMatchParticipant = {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  avatar_id: string | null;
  avatar_url?: string | null;
  submitted_at: string | null;
  left_at?: string | null;
  last_seen_at?: string | null;
  live_status?: LiveParticipantStatus | null;
  score: number | null;
  correct: number | null;
  total: number | null;
  duration_ms?: number | null;
  finish_rank?: number | null;
};

export type LiveMatchRoomLike = {
  status: "waiting" | "ready" | "playing" | "completed" | "cancelled";
  match_phase?: LiveMatchPhase | null;
  started_at?: string | null;
  active_player_count?: number | null;
  max_players?: number;
  server_time?: string | null;
};

export function parseTimestampMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function deriveLiveParticipantStatus(
  participant: Pick<LiveMatchParticipant, "submitted_at" | "left_at" | "last_seen_at" | "live_status">,
  serverNowMs: number,
  graceMs: number = PVP_DISCONNECT_GRACE_MS,
): LiveParticipantStatus {
  if (participant.live_status === "left" || participant.left_at) return "left";
  if (participant.live_status === "finished" || participant.submitted_at) return "finished";
  if (participant.live_status === "disconnected") return "disconnected";
  if (participant.live_status === "playing") {
    const lastSeen = parseTimestampMs(participant.last_seen_at);
    if (lastSeen != null && serverNowMs - lastSeen > graceMs) return "disconnected";
    return "playing";
  }
  const lastSeen = parseTimestampMs(participant.last_seen_at);
  if (lastSeen != null && serverNowMs - lastSeen > graceMs) return "disconnected";
  return "playing";
}

export function deriveLiveMatchPhase(
  room: LiveMatchRoomLike,
  participants: readonly LiveMatchParticipant[],
  serverNowMs: number = Date.now(),
): LiveMatchPhase {
  if (room.match_phase) return room.match_phase;
  if (room.status === "cancelled") return "cancelled";
  if (room.status === "completed") return "completed";
  if (room.status === "waiting" || room.status === "ready") return "waiting";

  const active = participants.filter(
    (participant) => deriveLiveParticipantStatus(participant, serverNowMs) !== "left",
  );
  const finished = active.filter(
    (participant) => deriveLiveParticipantStatus(participant, serverNowMs) === "finished",
  );
  const required = room.active_player_count ?? active.length;

  if (finished.length > 0 && finished.length < required) return "results_pending";
  return "in_progress";
}

export function summarizeLiveMatch(
  room: LiveMatchRoomLike,
  participants: readonly LiveMatchParticipant[],
  serverNowMs: number = Date.now(),
): {
  phase: LiveMatchPhase;
  totalPlayers: number;
  finishedCount: number;
  playingCount: number;
  disconnectedCount: number;
  leftCount: number;
} {
  const statuses = participants.map((participant) =>
    deriveLiveParticipantStatus(participant, serverNowMs),
  );
  const leftCount = statuses.filter((status) => status === "left").length;
  const finishedCount = statuses.filter((status) => status === "finished").length;
  const disconnectedCount = statuses.filter((status) => status === "disconnected").length;
  const playingCount = statuses.filter((status) => status === "playing").length;
  const totalPlayers =
    room.active_player_count ??
    Math.max(0, participants.length - leftCount);

  return {
    phase: deriveLiveMatchPhase(room, participants, serverNowMs),
    totalPlayers,
    finishedCount,
    playingCount,
    disconnectedCount,
    leftCount,
  };
}

export function formatMatchDuration(durationMs: number | null | undefined): string {
  if (durationMs == null || durationMs < 0) return "—";
  const totalSeconds = Math.round(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function liveStatusLabel(status: LiveParticipantStatus): string {
  switch (status) {
    case "finished":
      return "Finished";
    case "disconnected":
      return "Disconnected";
    case "left":
      return "Left match";
    default:
      return "Playing";
  }
}

export function matchPhaseLabel(phase: LiveMatchPhase): string {
  switch (phase) {
    case "waiting":
      return "Waiting";
    case "results_pending":
      return "In progress";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Match ended";
    default:
      return "In progress";
  }
}

export function isAuthoritativeFinal(phase: LiveMatchPhase): boolean {
  return phase === "completed";
}
