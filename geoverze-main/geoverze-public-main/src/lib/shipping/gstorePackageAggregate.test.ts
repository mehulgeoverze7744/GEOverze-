import assert from "node:assert/strict";
import test from "node:test";

import { aggregatePackageFromOrderLines } from "./gstorePackageAggregate.ts";
import {
  ORBIT_CANONICAL_FULFILLMENT_SLUG,
  ORBIT_LEGACY_ORDER_SLUG,
  indexFulfillmentRowsForOrderLines,
} from "./gstoreFulfillmentSlug.ts";
import type { FulfillmentRow } from "./shipmentEligibility.ts";

test("aggregates quantity-based total package weight", () => {
  const bloom: FulfillmentRow = {
    product_slug: "bloom",
    requires_shipping: true,
    logistics_ready: true,
    weight_g: 350,
    length_cm: 30,
    breadth_cm: 22,
    height_cm: 5,
  };
  const map = new Map([["bloom", bloom]]);
  const dims = aggregatePackageFromOrderLines([{ product_slug: "bloom", quantity: 2 }], map);
  assert.equal(dims.weightG, 700);
  assert.equal(dims.heightCm, 10);
  assert.equal(dims.lengthCm, 30);
});

test("historical ORBIT line slug uses canonical fulfillment dimensions", () => {
  const orbitRow: FulfillmentRow = {
    product_slug: ORBIT_CANONICAL_FULFILLMENT_SLUG,
    requires_shipping: true,
    logistics_ready: true,
    weight_g: 350,
    length_cm: 35,
    breadth_cm: 25,
    height_cm: 2,
  };
  const map = indexFulfillmentRowsForOrderLines([orbitRow], [ORBIT_LEGACY_ORDER_SLUG]);
  const dims = aggregatePackageFromOrderLines(
    [{ product_slug: ORBIT_LEGACY_ORDER_SLUG, quantity: 2 }],
    map,
  );
  assert.equal(dims.weightG, 700);
});

test("mixed quantities aggregate weight across lines", () => {
  const sticker: FulfillmentRow = {
    product_slug: "sticker-a",
    requires_shipping: true,
    logistics_ready: true,
    weight_g: 100,
    length_cm: 36,
    breadth_cm: 30,
    height_cm: 2,
  };
  const tee: FulfillmentRow = {
    product_slug: "tee-b",
    requires_shipping: true,
    logistics_ready: true,
    weight_g: 350,
    length_cm: 35,
    breadth_cm: 25,
    height_cm: 2,
  };
  const map = new Map([
    ["sticker-a", sticker],
    ["tee-b", tee],
  ]);
  const dims = aggregatePackageFromOrderLines(
    [
      { product_slug: "sticker-a", quantity: 1 },
      { product_slug: "tee-b", quantity: 2 },
    ],
    map,
  );
  assert.equal(dims.weightG, 800);
  assert.equal(dims.lengthCm, 36);
  assert.equal(dims.heightCm, 6);
});