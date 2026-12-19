import { describe, expect, it } from "vitest";

import { filterOrders, orderSearchHaystack } from "./filtering";
import { emptyOrderFilters, type StoreOrder } from "./types";

function sampleOrder(overrides: Partial<StoreOrder> = {}): StoreOrder {
  return {
    id: "09e47da1-dee4-4e06-8485-2b285ca58f89",
    orderNumber: "GV-10049",
    customer: "Test Customer",
    email: "ops@example.com",
    channel: "Gstore",
    status: "paid",
    lines: [],
    subtotal: 0,
    shipping: 0,
    discount: 0,
    total: 0,
    couponCode: null,
    shippingAddress: "",
    placedAt: "2026-12-19T17:22:15Z",
    updatedAt: "2026-12-19T17:22:15Z",
    paymentStatus: "paid",
    shipmentStatus: "pending",
    courierName: null,
    awb: null,
    trackingAvailable: false,
    orderEmailStatus: null,
    logisticsIncomplete: false,
    shipmentFilterBucket: "shipment_pending",
    timeline: [],
    ...overrides,
  };
}

describe("orderSearchHaystack", () => {
  it("includes order number and awb", () => {
    const haystack = orderSearchHaystack(sampleOrder({ awb: "SR12345" }));
    expect(haystack.join(" ")).toContain("GV-10049");
    expect(haystack.join(" ")).toContain("SR12345");
  });
});

describe("filterOrders search", () => {
  const orders = [sampleOrder()];

  it("finds GV-10049 by order number", () => {
    expect(filterOrders(orders, "gv-10049", emptyOrderFilters)).toHaveLength(1);
    expect(filterOrders(orders, "10049", emptyOrderFilters)).toHaveLength(1);
  });

  it("finds by UUID fragment", () => {
    expect(filterOrders(orders, "09e47da1", emptyOrderFilters)).toHaveLength(1);
  });

  it("finds by AWB when present", () => {
    const withAwb = [sampleOrder({ awb: "AWB998877" })];
    expect(filterOrders(withAwb, "awb998", emptyOrderFilters)).toHaveLength(1);
  });
});