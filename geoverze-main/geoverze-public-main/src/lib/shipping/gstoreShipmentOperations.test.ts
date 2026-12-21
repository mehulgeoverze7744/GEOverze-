import assert from "node:assert/strict";
import test from "node:test";

import { resolvePersistedEstimatedDeliveryDate } from "./shiprocketEtdParse.ts";
import { shiprocketLiveEnabled } from "./shiprocketClient.server.ts";

test("refresh tracking persists ETD from production tracking_data.etd", () => {
  const raw = {
    tracking_data: {
      etd: "2026-12-26 00:00:00",
      shipment_track: [{ edd: "2026-12-26 00:00:00" }],
    },
  };
  assert.equal(
    resolvePersistedEstimatedDeliveryDate({ incomingRaw: raw, previous: null }),
    "2026-12-26",
  );
});

test("operations stay in pending-only mode when live flag is off", () => {
  const prev = process.env["SHIPROCKET_LIVE_ENABLED"];
  delete process.env["SHIPROCKET_LIVE_ENABLED"];
  assert.equal(shiprocketLiveEnabled(), false);
  if (prev) process.env["SHIPROCKET_LIVE_ENABLED"] = prev;
});
