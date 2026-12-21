import { describe, expect, it } from "vitest";

import {
  formatAdminLastTrackingEvent,
  resolveGstoreTrackingUrl,
} from "./gstoreShipmentTrackingDisplay";

describe("formatAdminLastTrackingEvent", () => {
  it("shows awaiting scan for AWB with pickup scheduled and no event", () => {
    expect(
      formatAdminLastTrackingEvent({
        shipmentStatus: "pickup_scheduled",
        awb: "7D147434823",
        lastTrackingEvent: null,
      }),
    ).toBe("Awaiting first courier scan");
  });

  it("shows stored event when present", () => {
    expect(
      formatAdminLastTrackingEvent({
        shipmentStatus: "in_transit",
        awb: "7D147434823",
        lastTrackingEvent: "In Transit",
      }),
    ).toBe("In Transit");
  });
});

describe("resolveGstoreTrackingUrl", () => {
  it("uses tracking_url column first", () => {
    expect(
      resolveGstoreTrackingUrl({
        tracking_url: "https://track.example/awb",
        raw_last_payload: { track_url: "https://other" },
      }),
    ).toBe("https://track.example/awb");
  });

  it("falls back to raw_last_payload", () => {
    expect(
      resolveGstoreTrackingUrl({
        tracking_url: null,
        raw_last_payload: { tracking_data: { track_url: "https://nested/track" } },
      }),
    ).toBe("https://nested/track");
  });
});