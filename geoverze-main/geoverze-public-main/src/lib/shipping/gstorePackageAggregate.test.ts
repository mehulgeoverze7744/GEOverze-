import assert from "node:assert/strict";
import test from "node:test";

import { aggregatePackageFromOrderLines } from "./gstorePackageAggregate.ts";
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