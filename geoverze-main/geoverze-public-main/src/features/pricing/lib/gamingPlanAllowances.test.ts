import assert from "node:assert/strict";
import test from "node:test";

import {
  competitiveQuotaUpgradePrompt,
  formatCompetitiveAllowanceLine,
  isCompetitiveQuotaExhausted,
} from "./gamingPlanAllowances.ts";
import { getRemainingQuizzes, parseUserMembership } from "./membership.ts";

test("formatCompetitiveAllowanceLine matches official plan caps", () => {
  assert.equal(formatCompetitiveAllowanceLine(2, "pvp"), "2 PvP duels/month");
  assert.equal(formatCompetitiveAllowanceLine(30, "multiplayer"), "30 Multiplayer quizzes/month");
  assert.equal(formatCompetitiveAllowanceLine(null, "pvp"), "Unlimited PvP");
});

test("solo remaining is always unlimited in client snapshots", () => {
  const basic = parseUserMembership({
    user_id: "u1",
    tier: "basic",
    plan_name: "Basic",
    status: "active",
    pvp_limit: 30,
    multiplayer_limit: 30,
    pvp_access: true,
    multiplayer_access: true,
    quiz_usage: {
      period_start: "2026-12-01",
      solo_count: 99,
      pvp_count: 10,
      multiplayer_count: 5,
      total_count: 114,
    },
  });
  assert.ok(basic);
  const remaining = getRemainingQuizzes(basic);
  assert.equal(remaining.soloRemaining, null);
  assert.equal(remaining.pvpRemaining, 20);
  assert.equal(remaining.multiplayerRemaining, 25);
});

test("Basic with 29 PvP uses is not exhausted", () => {
  const basic = parseUserMembership({
    user_id: "u1",
    tier: "basic",
    plan_name: "Basic",
    status: "active",
    pvp_limit: 30,
    multiplayer_limit: 30,
    quiz_usage: { pvp_count: 29, multiplayer_count: 0 },
  });
  assert.ok(basic);
  assert.equal(isCompetitiveQuotaExhausted(basic, "pvp"), false);
  assert.equal(getRemainingQuizzes(basic).pvpRemaining, 1);
});

test("Basic with 30 PvP uses is exhausted but multiplayer remains", () => {
  const basic = parseUserMembership({
    user_id: "u1",
    tier: "basic",
    plan_name: "Basic",
    status: "active",
    pvp_limit: 30,
    multiplayer_limit: 30,
    quiz_usage: { pvp_count: 30, multiplayer_count: 2 },
  });
  assert.ok(basic);
  assert.equal(isCompetitiveQuotaExhausted(basic, "pvp"), true);
  assert.equal(isCompetitiveQuotaExhausted(basic, "multiplayer"), false);
  const prompt = competitiveQuotaUpgradePrompt(basic, "pvp");
  assert.equal(prompt.requiredTier, "pro");
});

test("Explorer exhausted PvP suggests Basic upgrade", () => {
  const explorer = parseUserMembership({
    user_id: "u1",
    tier: "explorer",
    plan_name: "Explorer",
    status: "active",
    pvp_limit: 2,
    multiplayer_limit: 2,
    quiz_usage: { pvp_count: 2, multiplayer_count: 0 },
  });
  assert.ok(explorer);
  const prompt = competitiveQuotaUpgradePrompt(explorer, "pvp");
  assert.equal(prompt.requiredTier, "basic");
});

test("Pro never reports competitive exhaustion", () => {
  const pro = parseUserMembership({
    user_id: "u1",
    tier: "pro",
    plan_name: "Pro",
    status: "active",
    pvp_limit: null,
    multiplayer_limit: null,
    quiz_usage: { pvp_count: 500, multiplayer_count: 500 },
  });
  assert.ok(pro);
  assert.equal(isCompetitiveQuotaExhausted(pro, "pvp"), false);
  assert.equal(isCompetitiveQuotaExhausted(pro, "multiplayer"), false);
});
