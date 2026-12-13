import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatWishlistOptionSummary,
  uniqueWishlistSlugs,
} from "./wishlist-display.ts";
import { GSTORE_PAYMENT_OPTION_KEY, GSTORE_PAYMENT_INR } from "./gstoreDualPricing.ts";

describe("wishlist helpers", () => {
  it("formats variant summary without internal payment option", () => {
    const summary = formatWishlistOptionSummary({
      Size: "L",
      Colour: "Black",
      [GSTORE_PAYMENT_OPTION_KEY]: GSTORE_PAYMENT_INR,
    });
    assert.equal(summary, "Size: L · Colour: Black");
  });

  it("dedupes slugs for server merge", () => {
    const items = [
      { id: "tee#Size:M", slug: "golden-arc-tshirt", options: { Size: "M" }, quantity: 1 },
      { id: "tee#Size:L", slug: "golden-arc-tshirt", options: { Size: "L" }, quantity: 1 },
    ];
    assert.deepEqual(uniqueWishlistSlugs(items), ["golden-arc-tshirt"]);
  });
});