import { describe, expect, it } from "vitest";

import { deriveShipmentFilterBucket } from "./shipmentFilters";
import { filterPendingShipmentSummaries, pendingShipmentOperationalHint } from "./pendingShipments";
import type { ShippingSummaryRow } from "./shipment-types";

const gv10049Summary: ShippingSummaryRow = {
  order_id: "09e47da1-dee4-4e06-8485-2b285ca58f89",
  order_number: "GV-10049",
  payment_status: "paid",
  order_status: "confirmed",
  created_at: "2026-12-19T17:22:15Z",
  shipment_id: "53e0d187-a6ce-40f6-90de-b51a27550ce4",
  shipment_status: "pending",
  courier_name: null,
  awb: null,
  tracking_url: null,
  tracking_available: false,
  order_email_status: null,
  logistics_incomplete: false,
};

describe("filterPendingShipmentSummaries", () => {
  it("includes GV-10049 pending paid row", () => {
    const rows = filterPendingShipmentSummaries([
      gv10049Summary,
      { ...gv10049Summary, order_id: "other", order_number: "GV-1", shipment_status: "none" },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.order_number).toBe("GV-10049");
  });
});

describe("GV-10049 visibility in order filters", () => {
  it("maps to shipment_pending bucket", () => {
    expect(
      deriveShipmentFilterBucket({
        payment_status: "paid",
        shipment_status: "pending",
        logistics_incomplete: false,
      }),
    ).toBe("shipment_pending");
  });
});

describe("pendingShipmentOperationalHint", () => {
  it("describes internal pending without carrier booking", () => {
    expect(pendingShipmentOperationalHint(gv10049Summary)).toMatch(/internal pending/i);
  });
});