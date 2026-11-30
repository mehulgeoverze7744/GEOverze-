import { describe, expect, it } from "vitest";

import { quizCreatorsFrom, summarizeQuizzes } from "./data";
import type { QuizRecord } from "./types";

function quiz(partial: Partial<QuizRecord> & Pick<QuizRecord, "id" | "creator">): QuizRecord {
  return {
    title: partial.title ?? partial.id,
    creatorId: "",
    category: "Capitals",
    difficulty: "Medium",
    questionCount: 0,
    durationMinutes: 5,
    status: "published",
    visibility: "Public",
    language: "English",
    tags: [],
    thumbnailLabel: "",
    timeLimitMinutes: 0,
    passingScore: 60,
    instructions: "",
    description: "",
    rewardXp: 0,
    rewardCredits: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    plays: 0,
    completionRate: 0,
    averageScore: 0,
    rating: 0,
    ratingCount: 0,
    questionIds: [],
    difficultyMix: { Easy: 0, Medium: 0, Hard: 0, Expert: 0 },
    playsSeries: [],
    activity: [],
    versions: [],
    ...partial,
  };
}

describe("quizCreatorsFrom", () => {
  it("returns unique sorted creator names from live quizzes", () => {
    expect(
      quizCreatorsFrom([
        quiz({ id: "1", creator: "Bela" }),
        quiz({ id: "2", creator: "Ada" }),
        quiz({ id: "3", creator: "Ada" }),
      ]),
    ).toEqual(["Ada", "Bela"]);
  });
});

describe("summarizeQuizzes", () => {
  it("counts live records without inventing extras", () => {
    const summary = summarizeQuizzes([
      quiz({ id: "1", creator: "Ada", status: "published", plays: 10 }),
      quiz({ id: "2", creator: "Ada", status: "draft", plays: 2 }),
    ]);
    expect(summary.total).toBe(2);
    expect(summary.published).toBe(1);
    expect(summary.draft).toBe(1);
    expect(summary.mostPlayed?.id).toBe("1");
  });
});
