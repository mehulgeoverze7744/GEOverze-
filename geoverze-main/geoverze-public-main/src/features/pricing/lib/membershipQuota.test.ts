import assert from "node:assert/strict";
import test from "node:test";

import { isPlayModeOpen } from "../../dashboard/lib/playAccess.ts";
import { getRemainingQuizzes, parseUserMembership } from "./membership.ts";
import type { SubscriptionPlanRow } from "../data/fetchSubscriptionCatalog.ts";

function plan(partial: Partial<SubscriptionPlanRow>): SubscriptionPlanRow {
  return {
    active: true,
    annual_price_cents: 0,
    created_at: "",
    credit_rollover_months: 1,
    display_name: "Test",
    gstore_discount_bps: 0,
    is_creator_plan: false,
    metadata: {},
    monthly_credit_grant: 0,
    monthly_price_cents: 0,
    monthly_quiz_limit: null,
    multiplayer_limit: null,
    pvp_limit: null,
    rollover_tier_key: "explorer",
    solo_quiz_limit: null,
    tier: "explorer",
    updated_at: "",
    ...partial,
  } as SubscriptionPlanRow;
}

function competitivePlayable(
  catalogPlan: SubscriptionPlanRow,
  mode: "pvp" | "multiplayer",
  membership: ReturnType<typeof parseUserMembership>,
): boolean {
  if (!membership) return false;
  const open = isPlayModeOpen(catalogPlan, mode);
  const remaining = getRemainingQuizzes(membership);
  const left = mode === "pvp" ? remaining.pvpRemaining : remaining.multiplayerRemaining;
  return open && (left == null || left > 0);
}

test("Explorer may play two PvP and two multiplayer quizzes per month", () => {
  const explorerPlan = plan({ pvp_limit: 2, multiplayer_limit: 2 });
  const membership = parseUserMembership({
    user_id: "u1",
    tier: "explorer",
    plan_name: "Explorer",
    status: "active",
    pvp_limit: 2,
    multiplayer_limit: 2,
    pvp_access: true,
    multiplayer_access: true,
    quiz_usage: { period_start: "2026-11-01", solo_count: 50, pvp_count: 0, multiplayer_count: 0, total_count: 50 },
  });
  assert.ok(membership);
  assert.equal(competitivePlayable(explorerPlan, "pvp", membership), true);
  assert.equal(competitivePlayable(explorerPlan, "multiplayer", membership), true);
  assert.equal(getRemainingQuizzes(membership).soloRemaining, null);
});

test("Basic may play thirty PvP and thirty multiplayer quizzes per month", () => {
  const basicPlan = plan({ tier: "basic", pvp_limit: 30, multiplayer_limit: 30 });
  const fresh = parseUserMembership({
    user_id: "u2",
    tier: "basic",
    plan_name: "Basic",
    status: "active",
    pvp_limit: 30,
    multiplayer_limit: 30,
    pvp_access: true,
    multiplayer_access: true,
    quiz_usage: { period_start: "2026-11-01", solo_count: 100, pvp_count: 0, multiplayer_count: 0, total_count: 100 },
  });
  assert.ok(fresh);
  assert.equal(competitivePlayable(basicPlan, "pvp", fresh), true);
  assert.equal(competitivePlayable(basicPlan, "multiplayer", fresh), true);
});

test("Basic 30th PvP attempt is blocked when monthly cap is exhausted", () => {
  const basicPlan = plan({ tier: "basic", pvp_limit: 30, multiplayer_limit: 30 });
  const afterPvp = parseUserMembership({
    user_id: "u2",
    tier: "basic",
    plan_name: "Basic",
    status: "active",
    pvp_limit: 30,
    multiplayer_limit: 30,
    pvp_access: true,
    multiplayer_access: true,
    quiz_usage: { period_start: "2026-11-01", solo_count: 10, pvp_count: 30, multiplayer_count: 0, total_count: 40 },
  });
  assert.ok(afterPvp);
  assert.equal(competitivePlayable(basicPlan, "pvp", afterPvp), false);
  assert.equal(getRemainingQuizzes(afterPvp).pvpRemaining, 0);
  assert.equal(competitivePlayable(basicPlan, "multiplayer", afterPvp), true);
});

test("Basic multiplayer cap is independent from PvP usage", () => {
  const basicPlan = plan({ tier: "basic", pvp_limit: 30, multiplayer_limit: 30 });
  const afterMp = parseUserMembership({
    user_id: "u2",
    tier: "basic",
    plan_name: "Basic",
    status: "active",
    pvp_limit: 30,
    multiplayer_limit: 30,
    pvp_access: true,
    multiplayer_access: true,
    quiz_usage: { period_start: "2026-11-01", solo_count: 4, pvp_count: 15, multiplayer_count: 30, total_count: 49 },
  });
  assert.ok(afterMp);
  assert.equal(competitivePlayable(basicPlan, "multiplayer", afterMp), false);
  assert.equal(getRemainingQuizzes(afterMp).multiplayerRemaining, 0);
  assert.equal(competitivePlayable(basicPlan, "pvp", afterMp), true);
});

test("Pro competitive modes stay open with unlimited caps", () => {
  const proPlan = plan({ tier: "pro", pvp_limit: null, multiplayer_limit: null });
  const membership = parseUserMembership({
    user_id: "u3",
    tier: "pro",
    plan_name: "Pro",
    status: "active",
    pvp_limit: null,
    multiplayer_limit: null,
    pvp_access: true,
    multiplayer_access: true,
    quiz_usage: {
      period_start: "2026-11-01",
      solo_count: 40,
      pvp_count: 25,
      multiplayer_count: 12,
      total_count: 77,
    },
  });
  assert.ok(membership);
  assert.equal(competitivePlayable(proPlan, "pvp", membership), true);
  assert.equal(competitivePlayable(proPlan, "multiplayer", membership), true);
  assert.equal(getRemainingQuizzes(membership).unlimited, true);
});

test("new calendar month resets remaining competitive quotas in the snapshot", () => {
  const basic = parseUserMembership({
    user_id: "u2",
    tier: "basic",
    plan_name: "Basic",
    status: "active",
    pvp_limit: 30,
    multiplayer_limit: 30,
    pvp_access: true,
    multiplayer_access: true,
    quiz_usage: { period_start: "2026-12-01", solo_count: 0, pvp_count: 0, multiplayer_count: 0, total_count: 0 },
  });
  assert.ok(basic);
  assert.equal(getRemainingQuizzes(basic).pvpRemaining, 30);
  assert.equal(getRemainingQuizzes(basic).multiplayerRemaining, 30);
});