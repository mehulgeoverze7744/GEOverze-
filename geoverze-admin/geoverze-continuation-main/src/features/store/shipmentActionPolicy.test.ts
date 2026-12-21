import { describe, expect, it } from "vitest";

import { getShipmentActionDecision } from "./shipmentActionPolicy";

describe("getShipmentActionDecision", () => {
  it("allows create for paid live mode with internal pending and no provider IDs (GV-10051)", () => {
    const decision = getShipmentActionDecision({
      action: "create_shipment",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: true,
      awb: null,
      providerOrderId: null,
      providerShipmentId: null,
    });
    expect(decision.allowed).toBe(true);
    expect(decision.reason).toMatch(/internal pending|Resumes the live/i);
  });

  it("blocks create when pending has a provider shipment ID", () => {
    const decision = getShipmentActionDecision({
      action: "create_shipment",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: true,
      awb: null,
      providerOrderId: null,
      providerShipmentId: "sr-123",
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/carrier shipment|provider ID|AWB/i);
  });

  it("blocks create when pending has an AWB", () => {
    const decision = getShipmentActionDecision({
      action: "create_shipment",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: true,
      awb: "AWB999",
      providerOrderId: null,
      providerShipmentId: null,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/carrier shipment|provider ID|AWB/i);
  });

  it("blocks assign AWB for internal pending without provider shipment ID", () => {
    const decision = getShipmentActionDecision({
      action: "assign_awb",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: true,
      awb: null,
      providerOrderId: null,
      providerShipmentId: null,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/create the carrier shipment first/i);
  });

  it("blocks schedule pickup for internal pending without AWB", () => {
    const decision = getShipmentActionDecision({
      action: "schedule_pickup",
      paymentStatus: "paid",
      shipmentStatus: "pending",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: true,
      awb: null,
      providerOrderId: null,
      providerShipmentId: null,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/create the carrier shipment|AWB/i);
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
        awb: "AWB1",
        providerOrderId: "o1",
        providerShipmentId: "s1",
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

  it("blocks create when carrier-booked created status exists", () => {
    const decision = getShipmentActionDecision({
      action: "create_shipment",
      paymentStatus: "paid",
      shipmentStatus: "created",
      logisticsIncomplete: false,
      shiprocketLiveEnabled: true,
      awb: null,
      providerOrderId: "o-1",
      providerShipmentId: "s-1",
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/carrier/i);
  });
});