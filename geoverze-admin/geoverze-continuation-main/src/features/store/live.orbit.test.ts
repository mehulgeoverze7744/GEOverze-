import { describe, expect, it } from "vitest";

import { applyOrbitAwareLogisticsToSummary } from "./live";
import type { FulfillmentRow, ShippingSummaryRow } from "./shipment-types";
import { ORBIT_CANONICAL_FULFILLMENT_SLUG, ORBIT_LEGACY_ORDER_SLUG } from "./gstoreFulfillmentSlug";

describe("applyOrbitAwareLogisticsToSummary", () => {
  it("clears logistics_incomplete for legacy ORBIT lines using canonical row", () => {
    const summary: ShippingSummaryRow = {
      order_id: "x",
      order_number: "GV-10008",
      payment_status: "paid",
      order_status: "confirmed",
      created_at: "2026-11-06T00:00:00Z",
      shipment_id: null,
      shipment_status: "none",
      courier_name: null,
      awb: null,
      tracking_url: null,
      tracking_available: false,
      order_email_status: null,
      logistics_incomplete: true,
    };
    const catalog: FulfillmentRow[] = [
      {
        product_slug: ORBIT_CANONICAL_FULFILLMENT_SLUG,
        requires_shipping: true,
        weight_g: 350,
        length_cm: 35,
        breadth_cm: 25,
        height_cm: 2,
        hsn_code: null,
        logistics_ready: true,
      },
    ];
    const next = applyOrbitAwareLogisticsToSummary(summary, [ORBIT_LEGACY_ORDER_SLUG], catalog);
    expect(next?.logistics_incomplete).toBe(false);
  });
});