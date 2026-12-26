import assert from "node:assert/strict";
import test from "node:test";

import {
  isPartyWordCategory,
  PARTY_WORD_CATEGORY_IDS,
  PARTY_WORD_CATEGORIES,
} from "./partyWordCategories.ts";

test("create screens expose fifteen stable category ids", () => {
  assert.equal(PARTY_WORD_CATEGORY_IDS.length, 15);
  assert.equal(PARTY_WORD_CATEGORIES.length, 15);
  const labels = new Set(PARTY_WORD_CATEGORIES.map((c) => c.id));
  for (const id of PARTY_WORD_CATEGORY_IDS) {
    assert.ok(labels.has(id));
    assert.ok(isPartyWordCategory(id));
  }
  assert.ok(!isPartyWordCategory("lifestyle_activities"));
});