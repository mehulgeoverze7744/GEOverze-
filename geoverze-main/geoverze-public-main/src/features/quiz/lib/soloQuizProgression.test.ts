import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { QuizQuestion } from "../data/types.ts";
import {
  SOLO_GUIDED_QUESTION_COUNT,
  isSoloQuizPlayMode,
  isSoloRevealCompatible,
  shouldAutoShowSoloOptions,
  shouldChargeForOptionReveal,
  shouldOfferLegacyEmojiLifeline,
  shouldOfferSoloPaidLifeline,
  soloQuizPhaseForIndex,
} from "./soloQuizProgression.ts";

const singleQ: QuizQuestion = {
  id: "q1",
  prompt: "Capital of France?",
  type: "single",
  options: [
    { id: "a", label: "Paris" },
    { id: "b", label: "Lyon" },
    { id: "c", label: "Nice" },
    { id: "d", label: "Lille" },
  ],
  answerId: "a",
};

const typedQ: QuizQuestion = {
  id: "q2",
  prompt: "Which animal?",
  type: "typed",
  accepted: ["Penguin"],
};

const mapQ: QuizQuestion = {
  id: "q3",
  prompt: "Tap Brazil",
  type: "map",
  regions: [{ id: "br", label: "Brazil", x: 40, y: 60 }],
  answerId: "br",
  boardArt: "world",
};

describe("solo quiz progression", () => {
  it("keeps the guided/challenge split configurable", () => {
    assert.equal(SOLO_GUIDED_QUESTION_COUNT, 5);
    assert.equal(soloQuizPhaseForIndex(0), "guided");
    assert.equal(soloQuizPhaseForIndex(4), "guided");
    assert.equal(soloQuizPhaseForIndex(5), "challenge");
    assert.equal(soloQuizPhaseForIndex(9), "challenge");
    assert.equal(soloQuizPhaseForIndex(5, 6), "guided");
  });

  it("treats only solo as the new gameplay rule", () => {
    assert.equal(isSoloQuizPlayMode("solo"), true);
    assert.equal(isSoloQuizPlayMode("pvp"), false);
    assert.equal(isSoloQuizPlayMode("multiplayer"), false);
    assert.equal(isSoloQuizPlayMode("practice"), false);
  });

  it("shows free options on questions 1–5 for compatible solo questions", () => {
    for (let index = 0; index < 5; index += 1) {
      assert.equal(shouldAutoShowSoloOptions("solo", index, singleQ), true);
      assert.equal(shouldOfferSoloPaidLifeline("solo", index, singleQ), false);
      assert.equal(shouldChargeForOptionReveal("solo", index, singleQ, "q-flag-blitz"), false);
    }
  });

  it("hides options and offers a 1-credit reveal on questions 6–10", () => {
    for (let index = 5; index < 10; index += 1) {
      assert.equal(shouldAutoShowSoloOptions("solo", index, singleQ), false);
      assert.equal(shouldOfferSoloPaidLifeline("solo", index, singleQ), true);
      assert.equal(shouldChargeForOptionReveal("solo", index, singleQ, "q-flag-blitz"), true);
      assert.equal(shouldOfferSoloPaidLifeline("solo", index, typedQ), true);
    }
  });

  it("applies to every category, not only emoji quizzes", () => {
    assert.equal(shouldAutoShowSoloOptions("solo", 0, singleQ), true);
    assert.equal(shouldOfferSoloPaidLifeline("solo", 6, singleQ), true);
    assert.equal(shouldOfferSoloPaidLifeline("solo", 6, typedQ), true);
  });

  it("does not force a paid reveal on map or other native question types", () => {
    assert.equal(isSoloRevealCompatible(mapQ), false);
    assert.equal(shouldOfferSoloPaidLifeline("solo", 6, mapQ), false);
    assert.equal(shouldAutoShowSoloOptions("solo", 0, mapQ), false);
  });

  it("does not change PvP or Multiplayer option visibility", () => {
    assert.equal(shouldAutoShowSoloOptions("pvp", 0, singleQ), false);
    assert.equal(shouldOfferSoloPaidLifeline("pvp", 6, singleQ), false);
    assert.equal(shouldOfferSoloPaidLifeline("multiplayer", 6, singleQ), false);
    assert.equal(shouldChargeForOptionReveal("pvp", 6, singleQ, "q-flag-blitz"), false);
  });

  it("keeps the legacy emoji lifeline on PvP emoji quizzes", () => {
    assert.equal(shouldOfferLegacyEmojiLifeline("pvp", "q-emo-atlas", typedQ), true);
    assert.equal(shouldOfferLegacyEmojiLifeline("solo", "q-emo-atlas", typedQ), false);
    assert.equal(shouldOfferLegacyEmojiLifeline("pvp", "q-flag-blitz", singleQ), false);
  });
});
