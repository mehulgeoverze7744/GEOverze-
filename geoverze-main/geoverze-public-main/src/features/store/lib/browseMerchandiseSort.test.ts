import assert from "node:assert/strict";
import test from "node:test";

import {
  browseMerchandisePriorityTier,
  productDetailShowsWashcareTab,
} from "../data/taxonomy.ts";

test("productDetailShowsWashcareTab hides Washcare for sticker category only", () => {
  assert.equal(productDetailShowsWashcareTab("tshirts"), true);
  assert.equal(productDetailShowsWashcareTab("hoodies"), true);
  assert.equal(productDetailShowsWashcareTab("accessories"), true);
  assert.equal(productDetailShowsWashcareTab("stickers"), false);
});

test("browseMerchandisePriorityTier uses category metadata", () => {
  assert.equal(browseMerchandisePriorityTier("tshirts", "merch"), 0);
  assert.equal(browseMerchandisePriorityTier("stickers", "merch"), 1);
  assert.equal(browseMerchandisePriorityTier("accessories", "merch"), 1);
  assert.equal(browseMerchandisePriorityTier("hoodies", "merch"), 2);
  assert.equal(browseMerchandisePriorityTier("mugs", "merch"), 2);
});