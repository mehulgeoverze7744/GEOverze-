import assert from "node:assert/strict";
import { test } from "node:test";

import { GUEST_HISTORY_REWARDS_SUMMARY, GUEST_PLAYER_SNAPSHOT } from "./guestDefaults.ts";

test("guest player snapshot uses zero account statistics", () => {
  assert.equal(GUEST_PLAYER_SNAPSHOT.credits, 0);
  assert.equal(GUEST_PLAYER_SNAPSHOT.xp, 0);
  assert.equal(GUEST_PLAYER_SNAPSHOT.totalQuizzes, 0);
  assert.equal(GUEST_PLAYER_SNAPSHOT.accuracy, 0);
  assert.equal(GUEST_PLAYER_SNAPSHOT.currentStreak, 0);
  assert.equal(GUEST_PLAYER_SNAPSHOT.countriesExplored, 0);
});

test("guest history rewards summary is fully zeroed", () => {
  assert.deepEqual(GUEST_HISTORY_REWARDS_SUMMARY, {
    quizzesCompleted: 0,
    accuracy: 0,
    wins: 0,
    creditsEarned: 0,
    badgesUnlocked: 0,
    badgesTotal: 0,
    badgeCompletion: 0,
  });
});