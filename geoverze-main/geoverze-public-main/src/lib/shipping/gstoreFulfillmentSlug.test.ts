import assert from "node:assert/strict";
import test from "node:test";

import {
  ORBIT_CANONICAL_FULFILLMENT_SLUG,
  ORBIT_LEGACY_ORDER_SLUG,
  fulfillmentSlugsToLoad,
  indexFulfillmentRowsForOrderLines,
  resolveGstoreFulfillmentSlug,
} from "./gstoreFulfillmentSlug.ts";
import type { FulfillmentRow } from "./shipmentEligibility.ts";

const orbitFulfillment: FulfillmentRow = {
  product_slug: ORBIT_CANONICAL_FULFILLMENT_SLUG,
  requires_shipping: true,
  logistics_ready: true,
  weight_g: 350,
  length_cm: 35,
  breadth_cm: 25,
  height_cm: 2,
};

test("resolveGstoreFulfillmentSlug maps historical ORBIT to canonical fulfillment", () => {
  assert.equal(resolveGstoreFulfillmentSlug(ORBIT_LEGACY_ORDER_SLUG), ORBIT_CANONICAL_FULFILLMENT_SLUG);
  assert.equal(resolveGstoreFulfillmentSlug(ORBIT_CANONICAL_FULFILLMENT_SLUG), ORBIT_CANONICAL_FULFILLMENT_SLUG);
  assert.equal(resolveGstoreFulfillmentSlug("eclipse"), "eclipse");
});

test("fulfillmentSlugsToLoad includes alias target without dropping order slug", () => {
  const load = fulfillmentSlugsToLoad([ORBIT_LEGACY_ORDER_SLUG, "eclipse"]);
  assert.ok(load.includes(ORBIT_LEGACY_ORDER_SLUG));
  assert.ok(load.includes(ORBIT_CANONICAL_FULFILLMENT_SLUG));
  assert.ok(load.includes("eclipse"));
  assert.equal(load.length, 3);
});

test("indexFulfillmentRowsForOrderLines keys by order line slug", () => {
  const map = indexFulfillmentRowsForOrderLines([orbitFulfillment], [ORBIT_LEGACY_ORDER_SLUG]);
  assert.equal(map.get(ORBIT_LEGACY_ORDER_SLUG)?.weight_g, 350);
  assert.equal(map.has(ORBIT_CANONICAL_FULFILLMENT_SLUG), false);
});