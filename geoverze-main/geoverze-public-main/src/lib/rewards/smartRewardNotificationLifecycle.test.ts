import assert from "node:assert/strict";
import { test } from "node:test";

import {
  classifyRewardProximity,
  shouldEmitNearRewardEvent,
  shouldEmitUnlockRewardEvent,
  staysEligibleWithoutNewUnlock,
} from "./smartRewardProximity.ts";

/** Documents expected event fan-out for concurrent-style transitions (mirrors SQL). */
function simulateTransitions(balanceSteps: number[], required: number) {
  const events: Array<"NEAR_REWARD" | "REWARD_UNLOCKED"> = [];
  let prev = classifyRewardProximity(balanceSteps[0] ?? 0, required);
  for (let i = 1; i < balanceSteps.length; i++) {
    const balance = balanceSteps[i]!;
    const next = classifyRewardProximity(balance, required);
    if (shouldEmitNearRewardEvent(prev, next)) events.push("NEAR_REWARD");
    if (shouldEmitUnlockRewardEvent(prev, next)) events.push("REWARD_UNLOCKED");
    prev = next;
  }
  return events;
}

test("duplicate unlock suppressed while remaining eligible", () => {
  assert.equal(staysEligibleWithoutNewUnlock("REWARD_UNLOCKED", "REWARD_UNLOCKED"), true);
  const events = simulateTransitions([9_000, 10_000, 10_050, 11_000], 10_000);
  assert.deepEqual(events, ["REWARD_UNLOCKED"]);
});

test("leave and re-enter near range re-arms near alert", () => {
  const events = simulateTransitions([9_800, 9_920, 9_700, 9_920], 10_000);
  assert.deepEqual(events, ["NEAR_REWARD", "NEAR_REWARD"]);
});

test("jump NOT_NEAR to unlocked yields single unlock event", () => {
  const events = simulateTransitions([5_000, 10_000], 10_000);
  assert.deepEqual(events, ["REWARD_UNLOCKED"]);
});

test("near then unlock in same evaluation path yields unlock only on second step", () => {
  const events = simulateTransitions([9_850, 9_950, 10_000], 10_000);
  assert.deepEqual(events, ["NEAR_REWARD", "REWARD_UNLOCKED"]);
});

test("unavailable reward: classification still uses real balance (client mirror)", () => {
  assert.equal(classifyRewardProximity(14_950, 15_000), "NEAR_REWARD");
});