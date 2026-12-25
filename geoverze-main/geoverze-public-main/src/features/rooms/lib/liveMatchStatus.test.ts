import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PVP_DISCONNECT_GRACE_MS,
  deriveLiveMatchPhase,
  deriveLiveParticipantStatus,
  formatMatchDuration,
  summarizeLiveMatch,
} from "./liveMatchStatus.ts";

const NOW = Date.parse("2026-12-22T10:00:00.000Z");

function player(
  id: string,
  extra: Partial<{
    submitted_at: string | null;
    left_at: string | null;
    last_seen_at: string | null;
    live_status: "playing" | "finished" | "disconnected" | "left" | null;
  }> = {},
) {
  return {
    id,
    user_id: id,
    username: id,
    display_name: id,
    avatar_id: null,
    submitted_at: extra.submitted_at ?? null,
    left_at: extra.left_at,
    last_seen_at: extra.last_seen_at,
    live_status: extra.live_status,
    score: extra.submitted_at ? 100 : null,
    correct: extra.submitted_at ? 1 : null,
    total: extra.submitted_at ? 1 : null,
  };
}

describe("live match status", () => {
  it("keeps unfinished connected players as PLAYING", () => {
    assert.equal(
      deriveLiveParticipantStatus(
        player("a", { last_seen_at: "2026-12-22T09:59:50.000Z" }),
        NOW,
      ),
      "playing",
    );
  });

  it("marks finished players even if presence is stale", () => {
    assert.equal(
      deriveLiveParticipantStatus(
        player("a", {
          submitted_at: "2026-12-22T09:58:00.000Z",
          last_seen_at: "2026-12-22T09:50:00.000Z",
        }),
        NOW,
      ),
      "finished",
    );
  });

  it("does not treat an explicit quit as a completed run", () => {
    assert.equal(
      deriveLiveParticipantStatus(
        player("a", { left_at: "2026-12-22T09:59:00.000Z" }),
        NOW,
      ),
      "left",
    );
  });

  it("marks stale presence as DISCONNECTED without inventing a forfeit", () => {
    const stale = new Date(NOW - PVP_DISCONNECT_GRACE_MS - 1).toISOString();
    assert.equal(
      deriveLiveParticipantStatus(player("a", { last_seen_at: stale }), NOW),
      "disconnected",
    );
  });

  it("stays IN_PROGRESS until someone finishes", () => {
    const phase = deriveLiveMatchPhase(
      { status: "playing", max_players: 2, active_player_count: 2 },
      [player("a"), player("b")],
      NOW,
    );
    assert.equal(phase, "in_progress");
  });

  it("moves to RESULTS_PENDING when the first player finishes", () => {
    const phase = deriveLiveMatchPhase(
      { status: "playing", max_players: 4, active_player_count: 4 },
      [
        player("a", { submitted_at: "2026-12-22T09:58:00.000Z" }),
        player("b"),
        player("c"),
        player("d"),
      ],
      NOW,
    );
    assert.equal(phase, "results_pending");
  });

  it("does not declare COMPLETED just because one player finished", () => {
    const summary = summarizeLiveMatch(
      { status: "playing", max_players: 2, active_player_count: 2 },
      [player("a", { submitted_at: "2026-12-22T09:58:00.000Z" }), player("b")],
      NOW,
    );
    assert.equal(summary.phase, "results_pending");
    assert.equal(summary.finishedCount, 1);
    assert.equal(summary.playingCount, 1);
  });

  it("uses the server match_phase when provided", () => {
    assert.equal(
      deriveLiveMatchPhase(
        { status: "playing", match_phase: "completed", max_players: 2 },
        [player("a"), player("b")],
        NOW,
      ),
      "completed",
    );
  });

  it("formats completion times as m:ss", () => {
    assert.equal(formatMatchDuration(125_000), "2:05");
    assert.equal(formatMatchDuration(null), "—");
  });
});
