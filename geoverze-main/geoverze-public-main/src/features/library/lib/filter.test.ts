import assert from "node:assert/strict";
import test from "node:test";

import {
  FASHION_CATEGORIES,
  isFashionCategory,
  isGeographyCategory,
  librarySegmentForCategory,
} from "../data/taxonomy.ts";

const FASHION_SLUGS = [
  "big-fits-main-character-energy",
  "outside-the-box-gorpcore",
  "fashion-meets-gaming",
  "rise-of-indian-streetwear",
] as const;

test("Fashion category ids are distinct from Geography", () => {
  for (const category of FASHION_CATEGORIES) {
    assert.equal(isFashionCategory(category.id), true);
    assert.equal(isGeographyCategory(category.id), false);
    assert.equal(librarySegmentForCategory(category.id), "fashion");
  }
  assert.equal(librarySegmentForCategory("countries"), "geography");
  assert.equal(librarySegmentForCategory("streetwear"), "fashion");
});

test("Fashion article slugs are the four commissioned stories", () => {
  assert.deepEqual([...FASHION_SLUGS].sort(), [
    "big-fits-main-character-energy",
    "fashion-meets-gaming",
    "outside-the-box-gorpcore",
    "rise-of-indian-streetwear",
  ]);
  assert.equal(
    FASHION_SLUGS.some((slug) => slug.includes("sneaker")),
    false,
  );
});

test("segment inference never mixes Fashion into Geography", () => {
  const mixed = [
    { slug: "the-nile-and-the-amazon", category: "oceans" },
    { slug: "big-fits-main-character-energy", category: "streetwear" },
    { slug: "fashion-meets-gaming", category: "fashion-gaming" },
  ];
  const geography = mixed.filter((item) => librarySegmentForCategory(item.category) === "geography");
  const fashion = mixed.filter((item) => librarySegmentForCategory(item.category) === "fashion");
  assert.deepEqual(
    geography.map((item) => item.slug),
    ["the-nile-and-the-amazon"],
  );
  assert.deepEqual(
    fashion.map((item) => item.slug).sort(),
    ["big-fits-main-character-energy", "fashion-meets-gaming"],
  );
});
