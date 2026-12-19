import { describe, expect, it } from "vitest";

import {
  ORBIT_CANONICAL_FULFILLMENT_SLUG,
  ORBIT_LEGACY_ORDER_SLUG,
  indexFulfillmentRowsForOrderLines,
  orderLogisticsIncomplete,
  resolveGstoreFulfillmentSlug,
} from "./gstoreFulfillmentSlug";
import type { FulfillmentRow } from "./shipment-types";

const orbitRow: FulfillmentRow = {
  product_slug: ORBIT_CANONICAL_FULFILLMENT_SLUG,
  requires_shipping: true,
  weight_g: 350,
  length_cm: 35,
  breadth_cm: 25,
  height_cm: 2,
  hsn_code: null,
  logistics_ready: true,
};

describe("resolveGstoreFulfillmentSlug", () => {
  it("maps legacy ORBIT line slug to canonical fulfilment slug", () => {
    expect(resolveGstoreFulfillmentSlug(ORBIT_LEGACY_ORDER_SLUG)).toBe(ORBIT_CANONICAL_FULFILLMENT_SLUG);
    expect(resolveGstoreFulfillmentSlug("off-the-map")).toBe("off-the-map");
  });
});

describe("indexFulfillmentRowsForOrderLines", () => {
  it("keys legacy line slug to canonical measurements without rewriting order data", () => {
    const map = indexFulfillmentRowsForOrderLines([orbitRow], [ORBIT_LEGACY_ORDER_SLUG]);
    const row = map.get(ORBIT_LEGACY_ORDER_SLUG);
    expect(row?.product_slug).toBe(ORBIT_LEGACY_ORDER_SLUG);
    expect(row?.weight_g).toBe(350);
    expect(row?.logistics_ready).toBe(true);
  });
});

describe("orderLogisticsIncomplete", () => {
  it("legacy ORBIT order is complete when canonical row is ready", () => {
    const map = indexFulfillmentRowsForOrderLines([orbitRow], [ORBIT_LEGACY_ORDER_SLUG]);
    expect(orderLogisticsIncomplete([ORBIT_LEGACY_ORDER_SLUG], map)).toBe(false);
  });
});