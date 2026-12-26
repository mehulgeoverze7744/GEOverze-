import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatCorrectLine,
  formatCreditsEarnedLabel,
  isScoreDraw,
} from "./matchResults.ts";

describe("matchResults", () => {
  it("detects equal top scores as a draw", () => {
    assert.equal(
      isScoreDraw([
        { score: 800, submitted_at: "t1" },
        { score: 800, submitted_at: "t2" },
      ]),
      true,
    );
    assert.equal(
      isScoreDraw([
        { score: 800, submitted_at: "t1" },
        { score: 700, submitted_at: "t2" },
      ]),
      false,
    );
  });

  it("formats correct counts without faking zeros", () => {
    assert.equal(formatCorrectLine(8, 10, true), "8/10");
    assert.equal(formatCorrectLine(null, 10, true), "—/10");
    assert.equal(formatCorrectLine(null, null, false), "…");
  });

  it("formats credits earned for first and second finisher", () => {
    assert.match(formatCreditsEarnedLabel(10, true), /\+10 CREDITS/);
    assert.match(formatCreditsEarnedLabel(0, true), /0 CREDITS/);
    assert.match(formatCreditsEarnedLabel(0, false), /Confirming/);
  });
});