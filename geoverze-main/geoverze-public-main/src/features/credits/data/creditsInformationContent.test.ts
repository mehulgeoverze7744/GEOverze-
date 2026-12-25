import assert from "node:assert/strict";
import test from "node:test";

import { CREDIT_RULES } from "../../progression/data/credits.ts";

import { CREDITS_EARNING_METHODS, CREDITS_FAQ } from "./creditsInformationContent.ts";

test("active earning methods include PvP and multiplayer", () => {
  const active = CREDITS_EARNING_METHODS.filter((m) => m.status === "active").map((m) => m.id);
  assert.ok(active.includes("pvp"));
  assert.ok(active.includes("multiplayer"));
});

test("FAQ references documented PvP award amounts", () => {
  const how = CREDITS_FAQ.find((f) => f.id === "how-earn");
  assert.ok(how);
  assert.match(how!.answer, /\+5/);
  assert.match(how!.answer, /\+1/);
  assert.equal(CREDIT_RULES.length >= 2, true);
});