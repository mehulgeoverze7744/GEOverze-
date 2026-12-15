import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { QuizQuestion } from "../data/types.ts";
import {
  gradeEmojiLifelineAnswer,
  isEmojiLifelineEligible,
  lifelineOptionsForQuestion,
  shuffleChoices,
} from "./emojiLifeline.ts";

const singleQ: QuizQuestion = {
  id: "q1",
  prompt: "Test",
  type: "single",
  options: [
    { id: "a", label: "Chile" },
    { id: "b", label: "Peru" },
    { id: "c", label: "Mexico" },
    { id: "d", label: "Argentina" },
  ],
  answerId: "a",
};

describe("emoji lifeline", () => {
  it("isEmojiLifelineEligible matches emoji fun single questions", () => {
    assert.equal(isEmojiLifelineEligible("q-emo-test", singleQ), true);
    assert.equal(isEmojiLifelineEligible("q-flag-blitz", singleQ), false);
  });

  it("shuffleChoices preserves length", () => {
    const shuffled = shuffleChoices(singleQ.options);
    assert.equal(shuffled.length, 4);
  });

  it("lifelineOptionsForQuestion returns four labels", () => {
    const options = lifelineOptionsForQuestion(singleQ);
    assert.equal(options.length, 4);
  });

  it("gradeEmojiLifelineAnswer accepts typed correct label before reveal", () => {
    assert.equal(gradeEmojiLifelineAnswer(singleQ, ["chile"], false, []), true);
  });

  it("gradeEmojiLifelineAnswer accepts option id after reveal", () => {
    assert.equal(
      gradeEmojiLifelineAnswer(singleQ, ["a"], true, singleQ.options),
      true,
    );
  });
});