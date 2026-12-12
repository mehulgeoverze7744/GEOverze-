import assert from "node:assert/strict";
import test from "node:test";

import { STOREFRONT_TEES } from "./storefront-product-data.ts";

const SCREEN_PRINT = /screen\s*[- ]?print/i;

test("signature tee highlights describe DTF printing, not screen printing", () => {
  assert.ok(STOREFRONT_TEES.length > 0, "expected signature tees in catalogue");
  for (const tee of STOREFRONT_TEES) {
    for (const line of tee.highlights) {
      assert.equal(
        SCREEN_PRINT.test(line),
        false,
        `tee ${tee.id} still mentions screen printing: ${line}`,
      );
    }
    if (tee.description) {
      assert.equal(
        SCREEN_PRINT.test(tee.description),
        false,
        `tee ${tee.id} description still mentions screen printing`,
      );
    }
  }
});

test("tees that list print-method highlights use DTF wording", () => {
  let withPrintHighlight = 0;
  for (const tee of STOREFRONT_TEES) {
    const printLine = tee.highlights.find((line) => /print/i.test(line));
    if (!printLine) continue;
    withPrintHighlight += 1;
    assert.ok(
      /dtf|direct-to-film/i.test(printLine),
      `tee ${tee.id} print highlight should be DTF: ${printLine}`,
    );
  }
  assert.ok(withPrintHighlight > 0, "expected at least one DTF print highlight line");
});