import assert from "node:assert/strict";
import test from "node:test";

import { browseMerchandisePriorityTier } from "../data/taxonomy.ts";

test("browseMerchandisePriorityTier uses category metadata", () => {
  assert.equal(browseMerchandisePriorityTier("tshirts", "merch"), 0);
  assert.equal(browseMerchandisePriorityTier("stickers", "merch"), 1);
  assert.equal(browseMerchandisePriorityTier("accessories", "merch"), 1);
  assert.equal(browseMerchandisePriorityTier("hoodies", "merch"), 2);
  assert.equal(browseMerchandisePriorityTier("mugs", "merch"), 2);
});