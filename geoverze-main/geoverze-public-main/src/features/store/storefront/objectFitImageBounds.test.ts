import assert from "node:assert/strict";
import test from "node:test";

import { clamp01, objectFitRenderedRect } from "./objectFitImageBounds.ts";

test("objectFitRenderedRect contain letterboxes wide image", () => {
  const rect = objectFitRenderedRect(400, 400, 800, 400, "contain");
  assert.equal(rect.width, 400);
  assert.equal(rect.height, 200);
  assert.equal(rect.x, 0);
  assert.equal(rect.y, 100);
});

test("objectFitRenderedRect cover fills and crops", () => {
  const rect = objectFitRenderedRect(400, 400, 800, 400, "cover");
  assert.equal(rect.width, 800);
  assert.equal(rect.height, 400);
  assert.equal(rect.x, -200);
  assert.equal(rect.y, 0);
});

test("clamp01", () => {
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(0.5), 0.5);
  assert.equal(clamp01(2), 1);
});
