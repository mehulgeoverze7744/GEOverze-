import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DRAW_PROMPTS, IMP_WORD_PAIRS } from "../data/partyWordBank.ts";
import {
  GEOGRAPHY_SPACE_CATEGORY_IDS,
  PARTY_ONLY_CATEGORY_IDS,
  PARTY_WORD_CATEGORY_IDS,
} from "../data/partyWordCategories.ts";
import { impPairKey, pairCluesAreSafe, pickDrawWordOptions, pickImpWordPair } from "./partyWordPicker.ts";

function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GEO_SET = new Set<string>(GEOGRAPHY_SPACE_CATEGORY_IDS);

describe("party word bank", () => {
  it("covers every requested category including geography and space", () => {
    const drawCats = new Set(DRAW_PROMPTS.map((word) => word.category));
    const impCats = new Set(IMP_WORD_PAIRS.map((pair) => pair.category));
    for (const category of PARTY_WORD_CATEGORY_IDS) {
      assert.ok(drawCats.has(category), `draw missing ${category}`);
      assert.ok(impCats.has(category), `imposter missing ${category}`);
    }
  });

  it("includes varied non-geography prompts across active categories", () => {
    const drawWords = DRAW_PROMPTS.map((word) => word.word.toLowerCase());
    for (const expected of ["smartphone", "pizza", "penguin", "football", "bicycle", "detective"]) {
      assert.ok(drawWords.includes(expected), `draw missing ${expected}`);
    }
    const secrets = IMP_WORD_PAIRS.map((pair) => pair.actualWord);
    for (const expected of ["SUNGLASSES", "PIZZA", "PENGUIN", "ROCKSTAR", "FOOTBALL", "VIKING"]) {
      assert.ok(secrets.includes(expected), `imposter missing ${expected}`);
    }
  });

  it("keeps geography and space as available categories", () => {
    for (const category of GEOGRAPHY_SPACE_CATEGORY_IDS) {
      assert.ok(DRAW_PROMPTS.some((word) => word.category === category));
      assert.ok(IMP_WORD_PAIRS.some((pair) => pair.category === category));
    }
    assert.ok(IMP_WORD_PAIRS.some((pair) => pair.actualWord === "PARIS"));
    assert.ok(IMP_WORD_PAIRS.some((pair) => pair.actualWord === "MARS"));
    assert.ok(IMP_WORD_PAIRS.some((pair) => pair.actualWord === "MOUNT EVEREST"));
  });

  it("is not dominated by geography", () => {
    const partyDraw = DRAW_PROMPTS.filter((word) => PARTY_ONLY_CATEGORY_IDS.includes(word.category)).length;
    const geoDraw = DRAW_PROMPTS.filter((word) => GEO_SET.has(word.category)).length;
    assert.ok(partyDraw > geoDraw);
  });

  it("has easy, medium, and hard prompts in non-geography categories", () => {
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      assert.ok(
        DRAW_PROMPTS.some((word) => word.difficulty === difficulty && PARTY_ONLY_CATEGORY_IDS.includes(word.category)),
      );
      assert.ok(
        IMP_WORD_PAIRS.some((pair) => pair.difficulty === difficulty && PARTY_ONLY_CATEGORY_IDS.includes(pair.category)),
      );
    }
  });

  it("stores unique semantically related GeoSus clues that do not reveal the word", () => {
    for (const pair of IMP_WORD_PAIRS) {
      assert.ok(pair.actualClues.length >= 3, `${pair.actualWord} needs clues`);
      assert.ok(pair.imposterClues.length >= 3, `${pair.imposterWord} needs clues`);
      assert.notEqual(pair.actualWord, pair.imposterWord);
      assert.ok(pairCluesAreSafe(pair), `${pair.actualWord} / ${pair.imposterWord} has a leaking clue`);
    }
  });

  it("does not reuse the same four clue templates across categories", () => {
    const signatures = IMP_WORD_PAIRS.map((pair) => pair.actualClues.join("|"));
    assert.equal(new Set(signatures).size, signatures.length);
  });
});

describe("party word picker", () => {
  it("can select everyday objects, food, animals, professions, and activities", () => {
    for (const category of [
      "everyday_objects",
      "food_drinks",
      "animals_nature",
      "professions_people",
      "lifestyle_activities",
    ] as const) {
      const picked = pickDrawWordOptions({
        words: DRAW_PROMPTS,
        difficulty: "easy",
        categories: [category],
        random: mulberry32(7),
      });
      assert.ok(picked.length > 0);
      assert.ok(picked.every((word) => word.category === category));
    }
  });

  it("mixes categories across consecutive rounds and skips recently used words", () => {
    const used: string[] = [];
    let avoid: (typeof DRAW_PROMPTS)[number]["category"] | null = null;
    const categories: string[] = [];
    for (let round = 0; round < 8; round += 1) {
      const options = pickDrawWordOptions({
        words: DRAW_PROMPTS,
        difficulty: "easy",
        usedWords: used,
        avoidCategory: avoid,
        random: mulberry32(20 + round),
      });
      assert.equal(options.length, 3);
      const uniqueCats = new Set(options.map((word) => word.category));
      assert.ok(uniqueCats.size >= 2, "options should mix categories when alternatives exist");
      if (avoid) {
        assert.ok(!options.some((word) => word.category === avoid));
      }
      const chosen = options[0]!;
      used.push(chosen.word);
      avoid = chosen.category;
      categories.push(chosen.category);
    }
    assert.equal(new Set(used).size, used.length);
    assert.ok(new Set(categories).size >= 4);
  });

  it("picks non-geography GeoSus secret words in mixed mode", () => {
    const used: string[] = [];
    const seen = new Set<(typeof IMP_WORD_PAIRS)[number]["category"]>();
    let avoid: (typeof IMP_WORD_PAIRS)[number]["category"] | null = null;
    for (let i = 0; i < 12; i += 1) {
      const pair = pickImpWordPair({
        pairs: IMP_WORD_PAIRS,
        difficulty: i % 2 === 0 ? "easy" : "medium",
        usedKeys: used,
        avoidCategory: avoid,
        random: mulberry32(90 + i),
      });
      assert.ok(pair);
      used.push(impPairKey(pair));
      avoid = pair.category;
      seen.add(pair.category);
    }
    assert.ok([...seen].some((category) => PARTY_ONLY_CATEGORY_IDS.includes(category)));
  });

  it("can still pick a geography secret word when that category is chosen", () => {
    const pair = pickImpWordPair({
      pairs: IMP_WORD_PAIRS,
      difficulty: "easy",
      category: "geography_countries",
      random: mulberry32(3),
    });
    assert.ok(pair);
    assert.equal(pair.category, "geography_countries");
  });
});
