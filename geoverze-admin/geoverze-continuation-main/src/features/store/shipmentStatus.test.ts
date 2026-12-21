import { describe, expect, it } from "vitest";

import { formatAdminShipmentPhaseLabel } from "./shipmentStatus";

describe("formatAdminShipmentPhaseLabel", () => {
  it("labels GV-10049-style internal pending", () => {
    expect(
      formatAdminShipmentPhaseLabel({
        shipmentStatus: "pending",
        awb: null,
        providerOrderId: null,
        providerShipmentId: null,
      }),
    ).toMatch(/Internal pending/i);
  });

  it("labels carrier in transit", () => {
    expect(
      formatAdminShipmentPhaseLabel({
        shipmentStatus: "in_transit",
        awb: "123",
      }),
    ).toBe("In transit");
  });
});