import assert from "node:assert/strict";
import test from "node:test";

import {
  hasHorizontalDocumentOverflow,
  RESPONSIVE_TEST_VIEWPORT_WIDTHS,
} from "./viewportOverflow.ts";

test("hasHorizontalDocumentOverflow is false when widths match", () => {
  assert.equal(hasHorizontalDocumentOverflow(390, 390), false);
  assert.equal(hasHorizontalDocumentOverflow(390.5, 390, 1), false);
});

test("hasHorizontalDocumentOverflow is true when scroll width exceeds viewport", () => {
  assert.equal(hasHorizontalDocumentOverflow(420, 390), true);
  assert.equal(hasHorizontalDocumentOverflow(392, 390, 1), true);
});

test("RESPONSIVE_TEST_VIEWPORT_WIDTHS covers mobile through desktop QA widths", () => {
  assert.ok(RESPONSIVE_TEST_VIEWPORT_WIDTHS.includes(375));
  assert.ok(RESPONSIVE_TEST_VIEWPORT_WIDTHS.includes(768));
  assert.ok(RESPONSIVE_TEST_VIEWPORT_WIDTHS.includes(1280));
});