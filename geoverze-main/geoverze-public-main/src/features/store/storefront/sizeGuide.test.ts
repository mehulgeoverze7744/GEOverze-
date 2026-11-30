import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { storefrontTeeCollectionLine } from "./storefront-product-data.ts";
import {
  BASIC_SERIES_SIZE_GUIDE,
  PRIME_SERIES_SIZE_GUIDE,
  checkoutSizeForProduct,
  formatInches,
  isSelectableTshirtSize,
  rowsForSizes,
  sizeGuideKindForCategory,
  tshirtSizeGuideForCollection,
  tshirtSizesFrom,
} from "./sizeGuide.ts";

describe("sizeGuide", () => {
  it("maps category slugs", () => {
    assert.equal(sizeGuideKindForCategory("hoodies"), "hoodies");
    assert.equal(sizeGuideKindForCategory("tshirts"), "tshirts");
    assert.equal(sizeGuideKindForCategory("accessories"), "apparel");
  });

  it("exposes separate BASIC and PRIME measurement configs", () => {
    assert.notEqual(BASIC_SERIES_SIZE_GUIDE, PRIME_SERIES_SIZE_GUIDE);
    assert.deepEqual(tshirtSizeGuideForCollection("basics"), BASIC_SERIES_SIZE_GUIDE);
    assert.deepEqual(tshirtSizeGuideForCollection("prime"), PRIME_SERIES_SIZE_GUIDE);
    assert.equal(BASIC_SERIES_SIZE_GUIDE.length, 5);
    assert.deepEqual(
      BASIC_SERIES_SIZE_GUIDE.map((row) => row.chestInches),
      [42, 44, 46, 48, 50],
    );
    assert.deepEqual(
      BASIC_SERIES_SIZE_GUIDE.map((row) => row.lengthInches),
      [27, 28, 29, 30, 31],
    );
    assert.equal(formatInches(42), '42"');
  });

  it("maps storefront tees to BASIC or PRIME from catalogue data", () => {
    assert.equal(storefrontTeeCollectionLine("flux-obsidian"), "basics");
    assert.equal(storefrontTeeCollectionLine("vanta-midnight"), "basics");
    assert.equal(storefrontTeeCollectionLine("cherry-blossom-tshirt"), "prime");
    assert.equal(storefrontTeeCollectionLine("golden-arc-tshirt"), "prime");
  });

  it("filters legacy rows to available sizes without inventing extras", () => {
    const rows = rowsForSizes(["S", "M", "L"]);
    assert.deepEqual(
      rows.map((row) => row.size),
      ["S", "M", "L"],
    );
  });

  it("offers S through XXL on apparel selectors and drops XS", () => {
    assert.equal(isSelectableTshirtSize("XS"), false);
    assert.equal(isSelectableTshirtSize("XXL"), true);
    assert.deepEqual(tshirtSizesFrom(["XS", "S", "M", "L", "XL", "XXL"]), [
      "S",
      "M",
      "L",
      "XL",
      "XXL",
    ]);
  });

  it("blocks XS on apparel checkout and accepts XXL for tees and hoodies", () => {
    assert.equal(checkoutSizeForProduct("tshirts", "XS"), undefined);
    assert.equal(checkoutSizeForProduct("tshirts", "XXL"), "XXL");
    assert.equal(checkoutSizeForProduct("tshirts", "M"), "M");
    assert.equal(checkoutSizeForProduct("hoodies", "XXL"), "XXL");
    assert.equal(checkoutSizeForProduct("hoodies", "XS"), undefined);
  });
});