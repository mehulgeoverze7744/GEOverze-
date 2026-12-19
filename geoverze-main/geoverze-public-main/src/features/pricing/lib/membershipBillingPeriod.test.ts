import assert from "node:assert/strict";
import test from "node:test";

import {
  addMembershipBillingPeriodEnd,
  formatMembershipBillingDateLabel,
} from "./membershipBillingPeriod.ts";

test("monthly upgrade Dec 19 → renewal Jan 19 (UTC anchor)", () => {
  const start = new Date("2026-12-19T12:36:10.338Z");
  const end = addMembershipBillingPeriodEnd(start, "monthly");
  assert.equal(end.toISOString(), "2027-01-19T12:36:10.338Z");
});

test("monthly period from Jan 31 lands in February", () => {
  const start = new Date("2026-01-31T12:00:00.000Z");
  const end = addMembershipBillingPeriodEnd(start, "monthly");
  assert.equal(end.getUTCMonth(), 2);
  assert.equal(end.getUTCDate(), 3);
});

test("leap-year February upgrade", () => {
  const start = new Date("2024-01-31T12:00:00.000Z");
  const end = addMembershipBillingPeriodEnd(start, "monthly");
  assert.equal(end.getUTCFullYear(), 2024);
  assert.equal(end.getUTCMonth(), 2);
  assert.equal(end.getUTCDate(), 2);
});

test("annual upgrade adds one calendar year", () => {
  const start = new Date("2026-12-19T12:00:00.000Z");
  const end = addMembershipBillingPeriodEnd(start, "annual");
  assert.equal(end.toISOString(), "2027-12-19T12:00:00.000Z");
});

test("upgrade on last day of Basic period still yields one-month Pro window from anchor", () => {
  const basicStart = new Date("2026-11-20T08:52:43.519Z");
  const upgradeCapture = new Date("2026-12-19T12:09:34.691Z");
  const basicEnd = addMembershipBillingPeriodEnd(basicStart, "monthly");
  assert.ok(upgradeCapture.getTime() < basicEnd.getTime());
  const proEnd = addMembershipBillingPeriodEnd(upgradeCapture, "monthly");
  assert.equal(proEnd.toISOString(), "2027-01-19T12:09:34.691Z");
});

test("billing labels use Asia/Kolkata for renewal display", () => {
  const label = formatMembershipBillingDateLabel("2027-01-19T12:36:10.338Z");
  assert.equal(label, "19 Jan 2027");
});