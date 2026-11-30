import assert from "node:assert/strict";
import { test } from "node:test";

import {
  REWARD_NEAR_THRESHOLD,
  classifyRewardProximity,
  creditsRemaining,
  nextNearCycle,
  shouldEmitNearRewardEvent,
  shouldEmitUnlockRewardEvent,
  staysEligibleWithoutNewUnlock,
  unlockEventCycleKey,
} from "./smartRewardProximity.ts";

const PS5 = 10_000;
const IPHONE = 15_000;

test("NOT_NEAR when more than 100 credits remain", () => {
  assert.equal(classifyRewardProximity(500, PS5), "NOT_NEAR");
  assert.equal(creditsRemaining(PS5, 500), 9500);
});

test("NEAR_REWARD at exactly 100 credits remaining", () => {
  assert.equal(creditsRemaining(PS5, PS5 - 100), 100);
  assert.equal(classifyRewardProximity(PS5 - 100, PS5), "NEAR_REWARD");
});

test("NEAR_REWARD at 99 credits remaining", () => {
  assert.equal(creditsRemaining(PS5, PS5 - 99), 99);
  assert.equal(classifyRewardProximity(PS5 - 99, PS5), "NEAR_REWARD");
});

test("REWARD_UNLOCKED at exact requirement and above", () => {
  assert.equal(classifyRewardProximity(PS5, PS5), "REWARD_UNLOCKED");
  assert.equal(classifyRewardProximity(PS5 + 1, PS5), "REWARD_UNLOCKED");
  assert.equal(creditsRemaining(PS5, PS5), 0);
});

test("direct NOT_NEAR to REWARD_UNLOCKED emits unlock only", () => {
  const prev = "NOT_NEAR";
  const next = "REWARD_UNLOCKED";
  assert.equal(shouldEmitNearRewardEvent(prev, next), false);
  assert.equal(shouldEmitUnlockRewardEvent(prev, next), true);
});

test("NEAR to UNLOCKED does not emit near", () => {
  const prev = "NEAR_REWARD";
  const next = "REWARD_UNLOCKED";
  assert.equal(shouldEmitNearRewardEvent(prev, next), false);
  assert.equal(shouldEmitUnlockRewardEvent(prev, next), true);
});

test("re-arm near cycle when re-entering from NOT_NEAR", () => {
  let cycle = 0;
  cycle = nextNearCycle("NOT_NEAR", "NEAR_REWARD", cycle);
  assert.equal(cycle, 1);
  cycle = nextNearCycle("NEAR_REWARD", "NOT_NEAR", cycle);
  assert.equal(cycle, 1);
  cycle = nextNearCycle("NOT_NEAR", "NEAR_REWARD", cycle);
  assert.equal(cycle, 2);
});

test("unlock generation increments only on transition into unlocked", () => {
  let gen = 0;
  gen = unlockEventCycleKey("NOT_NEAR", "REWARD_UNLOCKED", gen);
  assert.equal(gen, 1);
  gen = unlockEventCycleKey("REWARD_UNLOCKED", "REWARD_UNLOCKED", gen);
  assert.equal(gen, 1);
});

test("stays eligible without new unlock", () => {
  assert.equal(staysEligibleWithoutNewUnlock("REWARD_UNLOCKED", "REWARD_UNLOCKED"), true);
  assert.equal(shouldEmitUnlockRewardEvent("REWARD_UNLOCKED", "REWARD_UNLOCKED"), false);
});

test("multiple rewards: independent classification", () => {
  const balance = 14_950;
  assert.equal(classifyRewardProximity(balance, PS5), "REWARD_UNLOCKED");
  assert.equal(classifyRewardProximity(balance, IPHONE), "NEAR_REWARD");
  assert.equal(creditsRemaining(IPHONE, balance), 50);
});

test("threshold constant is 100", () => {
  assert.equal(REWARD_NEAR_THRESHOLD, 100);
});