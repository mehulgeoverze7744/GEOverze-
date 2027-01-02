import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { productBySlug } from "../data/products.ts";
import { gstoreQuickViewSpecChips } from "./gstoreQuickViewProductMeta.ts";

describe("gstoreQuickViewSpecChips", () => {
  test("prime signature tee surfaces GSM, cotton and fit from highlights", () => {
    const bloom = productBySlug("cherry-blossom-tshirt");
    assert.ok(bloom);
    const chips = gstoreQuickViewSpecChips(bloom);
    assert.ok(chips.some((c) => c === "240 GSM"));
    assert.ok(chips.some((c) => c === "100% Cotton"));
    assert.ok(chips.some((c) => /Oversized Fit/i.test(c)));
  });

  test("hoodie uses structured specs when present", () => {
    const hoodie = productBySlug("hoodie-every-point-has-a-story");
    assert.ok(hoodie);
    const chips = gstoreQuickViewSpecChips(hoodie);
    assert.ok(chips.some((c) => /420 gsm/i.test(c)));
    assert.ok(chips.some((c) => /Oversized Fit/i.test(c)));
  });
});