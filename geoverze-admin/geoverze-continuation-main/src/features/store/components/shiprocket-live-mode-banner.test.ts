import { describe, expect, it } from "vitest";

import { SHIPROCKET_LIVE_OFF_BANNER_COPY } from "./shiprocket-live-mode-banner";

describe("Shiprocket live-off messaging", () => {
  it("uses required banner copy", () => {
    expect(SHIPROCKET_LIVE_OFF_BANNER_COPY).toMatch(/Shiprocket live mode is OFF/i);
    expect(SHIPROCKET_LIVE_OFF_BANNER_COPY).toMatch(/no AWB or pickup/i);
  });
});