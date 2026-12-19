import { describe, expect, it } from "vitest";

import { parseShiprocketLiveModeResponse } from "./gstoreShipmentServerBridge";

describe("parseShiprocketLiveModeResponse", () => {
  it("fail-closed on HTTP errors and server faults", () => {
    expect(parseShiprocketLiveModeResponse({ ok: true, shiprocketLiveEnabled: true }, false)).toBe(
      false,
    );
    expect(parseShiprocketLiveModeResponse({ ok: false, code: "forbidden" }, true)).toBe(false);
    expect(parseShiprocketLiveModeResponse(null, true)).toBe(false);
  });

  it("returns true only when ok and flag are set", () => {
    expect(parseShiprocketLiveModeResponse({ ok: true, shiprocketLiveEnabled: false }, true)).toBe(
      false,
    );
    expect(parseShiprocketLiveModeResponse({ ok: true, shiprocketLiveEnabled: true }, true)).toBe(
      true,
    );
  });

  it("ignores extra fields (no credential leakage surface)", () => {
    const payload = {
      ok: true,
      shiprocketLiveEnabled: false,
      SHIPROCKET_PASSWORD: "must-not-appear",
    };
    expect(parseShiprocketLiveModeResponse(payload, true)).toBe(false);
    expect(Object.keys(payload)).toContain("SHIPROCKET_PASSWORD");
  });
});