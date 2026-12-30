import assert from "node:assert/strict";
import test from "node:test";

import { matchCouponToOwners, normalizeCouponCode, parsePersonalCoupon } from "./couponCode.ts";

test("normalises case and surrounding spaces with no prefix", () => {
  assert.equal(normalizeCouponCode("  mehul20  "), "MEHUL20");
  assert.equal(normalizeCouponCode("Rahul 15"), "RAHUL15");
});

test("MEHUL20 maps to username MEHUL and 20%", () => {
  const result = parsePersonalCoupon("mehul20", "Mehul", "user-1");
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.owner.username, "Mehul");
  assert.equal(result.percent, 20);
  assert.equal(result.code, "MEHUL20");
});

test("username containing a number: MEHUL720 is MEHUL7 + 20, not MEHUL + 720", () => {
  const result = matchCouponToOwners("MEHUL720", [
    { userId: "a", username: "MEHUL" },
    { userId: "b", username: "MEHUL7" },
  ]);
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.owner.username, "MEHUL7");
  assert.equal(result.owner.userId, "b");
  assert.equal(result.percent, 20);
});

test("rejects another customer's personal username", () => {
  const result = parsePersonalCoupon("RAHUL15", "MEHUL", "user-1");
  assert.equal("error" in result, true);
});

test("rejects codes with no trailing percentage", () => {
  const result = parsePersonalCoupon("MEHUL", "MEHUL", "user-1");
  assert.equal("error" in result, true);
});

test("rejects empty and illegal characters", () => {
  assert.equal("error" in matchCouponToOwners("   ", [{ userId: "a", username: "MEHUL" }]), true);
  assert.equal(
    "error" in matchCouponToOwners("MEHUL-20", [{ userId: "a", username: "MEHUL" }]),
    true,
  );
});

test("rejects a username that is not a registered owner", () => {
  const result = matchCouponToOwners("ISHITA25", [{ userId: "a", username: "MEHUL" }]);
  assert.equal("error" in result, true);
});

test("underscore usernames match as a literal prefix, not a wildcard", () => {
  const result = matchCouponToOwners("MEH_UL15", [
    { userId: "a", username: "MEH_UL" },
    { userId: "b", username: "MEHAUL" },
  ]);
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.owner.username, "MEH_UL");
  assert.equal(result.percent, 15);
});
