import assert from "node:assert/strict";
import test from "node:test";

import {
  gridLastRowStartColumn,
  storefrontGridColumnCountForWidth,
  storefrontProductsPerPage,
} from "./storefrontGridLayout.ts";

test("products per page is always a multiple of the active column count", () => {
  assert.equal(storefrontProductsPerPage(4), 8);
  assert.equal(storefrontProductsPerPage(3), 6);
  assert.equal(storefrontProductsPerPage(2), 4);
});

test("breakpoint column counts match storefront.css", () => {
  assert.equal(storefrontGridColumnCountForWidth(390), 2);
  assert.equal(storefrontGridColumnCountForWidth(900), 3);
  assert.equal(storefrontGridColumnCountForWidth(1400), 4);
});

test("gridLastRowStartColumn centers incomplete final rows", () => {
  assert.equal(gridLastRowStartColumn(4, 8), null);
  assert.equal(gridLastRowStartColumn(4, 9), 2);
  assert.equal(gridLastRowStartColumn(4, 10), 2);
  assert.equal(gridLastRowStartColumn(3, 7), 2);
  assert.equal(gridLastRowStartColumn(2, 3), 1);
});