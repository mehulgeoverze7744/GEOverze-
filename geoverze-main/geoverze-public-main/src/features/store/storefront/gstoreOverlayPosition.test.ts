import assert from "node:assert/strict";
import test from "node:test";

import {
  GSTORE_OVERLAY_EDGE_MAX_PX,
  GSTORE_OVERLAY_EDGE_MIN_PX,
  gstoreOverlayEdgeOffsetPx,
} from "./gstoreOverlayPosition.ts";

test("overlay edge offset matches Added to Cart clamp(16px, 3vw, 24px)", () => {
  assert.equal(gstoreOverlayEdgeOffsetPx(400), GSTORE_OVERLAY_EDGE_MIN_PX);
  assert.equal(gstoreOverlayEdgeOffsetPx(800), GSTORE_OVERLAY_EDGE_MAX_PX);
  assert.equal(gstoreOverlayEdgeOffsetPx(1920), GSTORE_OVERLAY_EDGE_MAX_PX);
  assert.equal(gstoreOverlayEdgeOffsetPx(600), 18);
});
