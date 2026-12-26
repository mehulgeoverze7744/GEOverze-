import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { QuizQuestion } from "../data/types.ts";
import {
  gradeEmojiLifelineAnswer,
  isEmojiLifelineEligible,
  lifelineOptionsForQuestion,
  normalizeCompetitiveAnswerForServer,
  normalizeTypedAnswerForServer,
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

  it("normalizeCompetitiveAnswerForServer maps a typed label to the canonical option id", () => {
    assert.deepEqual(normalizeCompetitiveAnswerForServer(["Chile"], singleQ), ["a"]);
    assert.deepEqual(normalizeCompetitiveAnswerForServer(["a"], singleQ), ["a"]);
  });

  it("normalizeTypedAnswerForServer maps lifeline ids to labels for RPC grading", () => {
    const typedQ: QuizQuestion = {
      id: "t1",
      prompt: "x",
      type: "typed",
      accepted: ["Chile"],
      options: [],
      answerId: "",
    };
    assert.deepEqual(normalizeTypedAnswerForServer(["chile"], typedQ, [typedQ]), ["chile"]);
    const resolved = normalizeTypedAnswerForServer(["lifeline-0"], typedQ, [typedQ]);
    assert.equal(resolved?.length, 1);
    assert.notEqual(resolved?.[0], "lifeline-0");
  });

  it("gradeEmojiLifelineAnswer accepts option id after reveal", () => {
    assert.equal(
      gradeEmojiLifelineAnswer(singleQ, ["a"], true, singleQ.options),
      true,
    );
  });
});