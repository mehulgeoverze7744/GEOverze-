import { describe, expect, it } from "vitest";

import { normalizeOrderShippingDetailFulfillment } from "./shippingApi";
import type { FulfillmentRow, OrderShippingDetail } from "@/features/store/shipment-types";
import { ORBIT_LEGACY_ORDER_SLUG } from "@/features/store/gstoreFulfillmentSlug";

describe("normalizeOrderShippingDetailFulfillment", () => {
  it("attaches orbit-tshirt fulfilment to legacy line slug", () => {
    const orbit: FulfillmentRow = {
      product_slug: "orbit-tshirt",
      requires_shipping: true,
      weight_g: 350,
      length_cm: 35,
      breadth_cm: 25,
      height_cm: 2,
      hsn_code: null,
      logistics_ready: true,
    };
    const detail: OrderShippingDetail = {
      order: {},
      items: [{ product_slug: ORBIT_LEGACY_ORDER_SLUG }],
      shipment: null,
      shipment_events: [],
      notifications: [],
      fulfillment: [orbit],
    };
    const normalized = normalizeOrderShippingDetailFulfillment(detail);
    expect(normalized.fulfillment).toHaveLength(1);
    expect(normalized.fulfillment[0]?.product_slug).toBe(ORBIT_LEGACY_ORDER_SLUG);
    expect(normalized.fulfillment[0]?.weight_g).toBe(350);
  });
});