import { describe, expect, it } from "vitest";

import { getShipmentActionDecision } from "./shipmentActionPolicy";

const GV_10049_ID = "09e47da1-dee4-4e06-8485-2b285ca58f89";

describe("getShipmentActionDecision", () => {
  it("disables create when pending active shipment exists (GV-10049)", () => {
    const decision = getShipmentActionDecision({
      action: "create_shipment",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: false,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/active shipment/i);
    expect(GV_10049_ID.length).toBeGreaterThan(0);
  });

  it("disables retry for pending shipments", () => {
    const decision = getShipmentActionDecision({
      action: "retry_shipment",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: false,
    });
    expect(decision.allowed).toBe(false);
  });

  it("allows retry only for failed shipments", () => {
    expect(
      getShipmentActionDecision({
        action: "retry_shipment",
        paymentStatus: "paid",
        shipmentStatus: "failed",
        logisticsIncomplete: false,
        shiprocketLiveEnabled: false,
      }).allowed,
    ).toBe(true);
    expect(
      getShipmentActionDecision({
        action: "retry_shipment",
        paymentStatus: "paid",
        shipmentStatus: "created",
        logisticsIncomplete: false,
        shiprocketLiveEnabled: true,
      }).allowed,
    ).toBe(false);
  });

  it("blocks carrier write actions when live mode is off", () => {
    for (const action of ["assign_awb", "schedule_pickup", "refresh_tracking"] as const) {
      const decision = getShipmentActionDecision({
        action,
        paymentStatus: "paid",
        shipmentStatus: "created",
        logisticsIncomplete: false,
        shiprocketLiveEnabled: false,
        hasProviderShipmentId: true,
        hasAwb: true,
      });
      expect(decision.allowed).toBe(false);
      expect(decision.reason).toMatch(/live mode is off/i);
    }
  });

  it("allows check serviceability when paid", () => {
    const decision = getShipmentActionDecision({
      action: "check_serviceability",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: false,
    });
    expect(decision.allowed).toBe(true);
  });
});