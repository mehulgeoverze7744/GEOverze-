import assert from "node:assert/strict";
import test from "node:test";

import type { QuizQuestion } from "../data/types";
import {
  detectAnswerLeakage,
  sanitizeQuestionForPlay,
} from "./quizAnswerLeakage.ts";

const ghanaLeak: QuizQuestion = {
  id: "gh",
  type: "image",
  prompt: "Select the flag of Ghana.",
  explanation: "Ghana uses red, gold, and green with a black star.",
  media: { kind: "flag", glyph: "🇬🇭", caption: "Horizontal tricolour with a black star" },
  options: [
    { id: "a", label: "Senegal", glyph: "🇸🇳" },
    { id: "b", label: "Ghana", glyph: "🇬🇭" },
    { id: "c", label: "Cameroon", glyph: "🇨🇲" },
    { id: "d", label: "Guinea", glyph: "🇬🇳" },
  ],
  answerId: "b",
};

test("flag selection with clue media is flagged as leakage", () => {
  const issues = detectAnswerLeakage(ghanaLeak);
  assert.ok(issues.some((i) => i.code === "image-select-shows-target-flag"));
  assert.ok(issues.some((i) => i.code === "clue-media-matches-answer"));
});

test("sanitize removes clue media and rewrites Ghana prompt", () => {
  const safe = sanitizeQuestionForPlay(ghanaLeak);
  assert.equal(safe.type, "image");
  assert.equal(safe.media, undefined);
  assert.equal(safe.prompt, "Which flag belongs to Ghana?");
});

test("country identification with flag tiles converts to text single choice", () => {
  const canadaTiles: QuizQuestion = {
    id: "ca",
    type: "image",
    prompt: "Which country flies this flag?",
    media: { kind: "flag", glyph: "🇨🇦", caption: "Maple leaf" },
    options: [
      { id: "a", label: "Switzerland", glyph: "🇨🇭" },
      { id: "b", label: "Canada", glyph: "🇨🇦" },
      { id: "c", label: "Peru", glyph: "🇵🇪" },
      { id: "d", label: "Austria", glyph: "🇦🇹" },
    ],
    answerId: "b",
  };
  const safe = sanitizeQuestionForPlay(canadaTiles);
  assert.equal(safe.type, "single");
  assert.equal(safe.media?.kind, "flag");
  assert.equal((safe as Extract<QuizQuestion, { type: "single" }>).options[0].glyph, undefined);
});

test("legitimate identify-from-flag single choice stays intact", () => {
  const japan: QuizQuestion = {
    id: "jp",
    type: "single",
    prompt: "Which country flies this flag?",
    media: { kind: "flag", glyph: "🇯🇵", caption: "Red disc on white" },
    options: [
      { id: "a", label: "Bangladesh" },
      { id: "b", label: "Japan" },
      { id: "c", label: "Palau" },
    ],
    answerId: "b",
  };
  const issues = detectAnswerLeakage(japan);
  assert.equal(issues.length, 0);
  assert.equal(sanitizeQuestionForPlay(japan).media?.kind, "flag");
});