import { describe, expect, it } from "vitest";

import {
  extractShiprocketLabelUrlFromPayload,
  resolveGstoreShippingLabelState,
} from "./gstoreShipmentLabelDisplay";

describe("resolveGstoreShippingLabelState", () => {
  it("prefers raw_last_payload.gvrze_label_url", () => {
    const state = resolveGstoreShippingLabelState({
      awb: "7D147434823",
      provider_shipment_id: "99",
      raw_last_payload: {
        gvrze_label_url: "https://cdn.shiprocket.in/pilot-label.pdf",
        label_response: { file_url: "https://cdn.shiprocket.in/other.pdf" },
      },
    });
    expect(state.url).toBe("https://cdn.shiprocket.in/pilot-label.pdf");
    expect(state.source).toBe("gvrze_label_url");
    expect(state.canRetry).toBe(false);
  });

  it("falls back to label_response extraction", () => {
    const state = resolveGstoreShippingLabelState({
      awb: "AWB1",
      provider_shipment_id: "1",
      raw_last_payload: {
        label_response: { file_url: "https://cdn.shiprocket.in/from-response.pdf" },
      },
    });
    expect(state.url).toBe("https://cdn.shiprocket.in/from-response.pdf");
    expect(state.source).toBe("label_response");
  });

  it("offers retry when live, booked, and label missing", () => {
    const state = resolveGstoreShippingLabelState(
      { awb: "AWB1", provider_shipment_id: "sr-9", raw_last_payload: {} },
      { shiprocketLive: true },
    );
    expect(state.url).toBeNull();
    expect(state.canRetry).toBe(true);
    expect(state.statusMessage).toMatch(/not been generated/i);
  });

  it("reports Shiprocket message for GV-10051 label_response shape", () => {
    const state = resolveGstoreShippingLabelState(
      {
        awb: "7D147434823",
        provider_shipment_id: "1822041882",
        raw_last_payload: {
          label_response: { response: "error while creating label", label_created: 0 },
        },
      },
      { shiprocketLive: true },
    );
    expect(state.url).toBeNull();
    expect(state.canRetry).toBe(true);
    expect(state.statusMessage).toMatch(/error while creating label/i);
  });
});

describe("extractShiprocketLabelUrlFromPayload", () => {
  it("reads file_url", () => {
    expect(
      extractShiprocketLabelUrlFromPayload({ file_url: "https://example.com/l.pdf" }),
    ).toBe("https://example.com/l.pdf");
  });
});