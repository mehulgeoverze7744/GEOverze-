import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CART_DRAWER_FEATURED_SLUGS,
  CART_DRAWER_RECOMMENDED_COUNT,
  cartDrawerRecommendedTees,
} from "./cartDrawerRecommendations.ts";
import { STOREFRONT_TEES } from "./storefront-product-data.ts";

describe("cartDrawerRecommendedTees", () => {
  it("returns five live catalogue tees in the Frame 11 featured order", () => {
    const recommended = cartDrawerRecommendedTees();
    assert.equal(recommended.length, CART_DRAWER_RECOMMENDED_COUNT);
    assert.deepEqual(
      recommended.map((tee) => tee.id),
      [...CART_DRAWER_FEATURED_SLUGS],
    );
    for (const tee of recommended) {
      assert.ok(STOREFRONT_TEES.some((live) => live.id === tee.id));
      assert.ok(tee.image.src.length > 0);
    }
  });

  it("skips products already in the bag and fills from the live catalogue", () => {
    const recommended = cartDrawerRecommendedTees(["eclipse", "ignite"]);
    assert.equal(recommended.length, CART_DRAWER_RECOMMENDED_COUNT);
    assert.equal(
      recommended.some((tee) => tee.id === "eclipse" || tee.id === "ignite"),
      false,
    );
    assert.equal(recommended[0]?.id, "cherry-blossom-tshirt");
  });
});
