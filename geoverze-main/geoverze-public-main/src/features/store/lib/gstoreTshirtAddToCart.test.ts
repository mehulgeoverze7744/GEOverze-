import assert from "node:assert/strict";
import test from "node:test";

import type { Product } from "../data/products.ts";
import { toGstoreDualPaymentCartLine } from "./gstoreDualPricing.ts";
import {
  isTshirtSizeAvailable,
  optionsWithoutTshirtSize,
  optionsWithoutTshirtSizeFrom,
  productRequiresTshirtSizeSelection,
  shouldOpenTshirtSizeModal,
  tshirtSizeOptionValues,
} from "./gstoreTshirtAddToCart.ts";

function stubProduct(
  overrides: Partial<Product> & Pick<Product, "slug" | "category" | "options">,
): Product {
  return {
    id: overrides.slug,
    name: overrides.slug,
    tagline: "",
    description: "",
    group: "merch",
    price: 250_000,
    compareAt: null,
    credits: 400,
    mode: "hybrid",
    rating: 0,
    reviews: 0,
    popularity: 0,
    stock: "in-stock",
    releasedAt: "",
    limited: false,
    featured: false,
    bestSeller: false,
    features: [],
    specs: [],
    tags: [],
    comingSoon: false,
    ...overrides,
  };
}

const cherryBlossom = stubProduct({
  slug: "cherry-blossom-tshirt",
  name: "Cherry Blossom T-Shirt",
  category: "tshirts",
  options: [
    { label: "Size", values: ["XS", "S", "M", "L", "XL", "XXL"] },
    { label: "Colour", values: ["Cherry Blossom Pink"] },
  ],
});

test("Cherry Blossom requires a size and exposes S–XXL", () => {
  assert.equal(productRequiresTshirtSizeSelection(cherryBlossom), true);
  assert.deepEqual(tshirtSizeOptionValues(cherryBlossom), ["S", "M", "L", "XL", "XXL"]);
  assert.equal(isTshirtSizeAvailable(cherryBlossom, "M"), true);
  assert.equal(isTshirtSizeAvailable(cherryBlossom, "XS"), false);
  assert.equal(optionsWithoutTshirtSize(cherryBlossom)["Size"], undefined);
  assert.equal(optionsWithoutTshirtSize(cherryBlossom)["Colour"], "Cherry Blossom Pink");
  assert.equal(shouldOpenTshirtSizeModal(cherryBlossom), true);
  assert.equal(shouldOpenTshirtSizeModal(cherryBlossom, { Colour: "Cherry Blossom Pink" }), true);
  assert.equal(shouldOpenTshirtSizeModal(cherryBlossom, { Size: "M" }), false);
});

test("accessories do not require the T-shirt size modal", () => {
  const stickers = stubProduct({
    slug: "different-by-default",
    category: "stickers",
    options: [],
  });
  assert.equal(productRequiresTshirtSizeSelection(stickers), false);
});

test("hoodies keep existing add-to-cart and skip the T-shirt size modal", () => {
  const hoodie = stubProduct({
    slug: "hoodie-every-point-has-a-story",
    category: "hoodies",
    options: [{ label: "Size", values: ["S", "M", "L", "XL", "XXL"] }],
  });
  assert.equal(productRequiresTshirtSizeSelection(hoodie), false);
});

test("same product different sizes produce separate cart line ids", () => {
  const medium = toGstoreDualPaymentCartLine(cherryBlossom, { Size: "M" }, 1, "inr");
  const large = toGstoreDualPaymentCartLine(cherryBlossom, { Size: "L" }, 1, "inr");
  assert.equal(medium.options["Size"], "M");
  assert.equal(large.options["Size"], "L");
  assert.notEqual(medium.id, large.id);
  assert.equal(toGstoreDualPaymentCartLine(cherryBlossom, { Size: "M" }, 1, "inr").id, medium.id);
});

test("sold-out T-shirts expose no selectable sizes", () => {
  const soldOut = stubProduct({
    ...cherryBlossom,
    stock: "sold-out",
  });
  assert.equal(isTshirtSizeAvailable(soldOut, "M"), false);
  assert.equal(isTshirtSizeAvailable(soldOut, "L"), false);
});

test("caller option bags drop Size but keep colour", () => {
  assert.deepEqual(optionsWithoutTshirtSizeFrom({ Size: "S", Colour: "Black" }), {
    Colour: "Black",
  });
  assert.deepEqual(optionsWithoutTshirtSizeFrom(undefined), {});
});
