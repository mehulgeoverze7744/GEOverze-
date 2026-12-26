import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isStorefrontDiscoverableSlug,
  TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS,
} from "../data/catalogAvailability.ts";
import { STOREFRONT_TEES } from "../storefront/storefront-product-data.ts";

import {
  gstoreOrdersShowcaseProducts,
  repeatShowcaseSequence,
} from "./gstoreOrdersShowcase.ts";

describe("gstoreOrdersShowcaseProducts", () => {
  it("includes live catalogue tees and excludes hidden Monogram colourways", () => {
    const items = gstoreOrdersShowcaseProducts();
    const slugs = items.map((item) => item.slug);
    const expected = STOREFRONT_TEES.filter((tee) => isStorefrontDiscoverableSlug(tee.id)).map(
      (tee) => tee.id,
    );

    assert.equal(items.length, expected.length);
    assert.ok(items.length >= 8, `expected a full catalogue showcase, got ${items.length}`);
    assert.ok(slugs.includes("eclipse"));
    assert.ok(slugs.includes("ignite"));
    assert.equal(slugs.includes("eden"), false);
    assert.ok(slugs.includes("vanta-midnight"));
    assert.ok(!slugs.includes("monogram-starlight"));
    assert.ok(!slugs.includes("monogram-espresso"));
    assert.ok(!slugs.includes("monogram"));

    for (const hidden of TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS) {
      assert.equal(slugs.includes(hidden), false, hidden);
    }

    for (const item of items) {
      assert.ok(item.src.length > 0, item.slug);
      assert.ok(!item.src.includes("figma.com"), item.slug);
    }
  });

  it("repeats a short sequence enough times for a seamless loop half", () => {
    assert.deepEqual(repeatShowcaseSequence(["a", "b"], 8), [
      "a",
      "b",
      "a",
      "b",
      "a",
      "b",
      "a",
      "b",
    ]);
    assert.deepEqual(repeatShowcaseSequence(["a", "b", "c", "d", "e", "f", "g", "h"], 8), [
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
      "g",
      "h",
    ]);
    assert.deepEqual(repeatShowcaseSequence([], 8), []);
  });
});
