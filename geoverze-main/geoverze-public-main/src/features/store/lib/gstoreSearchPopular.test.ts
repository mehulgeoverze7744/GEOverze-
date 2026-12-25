import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS } from "../data/catalogAvailability.ts";
import { gstoreOrdersShowcaseProducts } from "./gstoreOrdersShowcase.ts";
import { GSTORE_SEARCH_POPULAR } from "./gstoreSearchPopular.ts";

describe("Gstore search modal destinations", () => {
  it("maps popular chips to existing category slugs", () => {
    assert.deepEqual(
      GSTORE_SEARCH_POPULAR.map((chip) => chip.label),
      ["T-Shirts", "Hoodie", "Accessories"],
    );
    assert.deepEqual(
      GSTORE_SEARCH_POPULAR.map((chip) => chip.slug),
      ["tshirts", "hoodies", "accessories"],
    );
  });

  it("uses discoverable catalogue thumbnails and excludes hidden Monogram listings", () => {
    const slugs = gstoreOrdersShowcaseProducts().map((item) => item.slug);
    assert.ok(slugs.length >= 8);
    for (const hidden of TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS) {
      assert.equal(slugs.includes(hidden), false, hidden);
    }
    assert.ok(!slugs.includes("monogram"));
  });
});
