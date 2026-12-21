import assert from "node:assert/strict";
import test from "node:test";

import {
  AWAITING_COURIER_ESTIMATE,
  extractShiprocketEstimatedDeliveryDate,
  formatEstimatedDeliveryDateLabel,
  normalizeShiprocketDateOnly,
  resolvePersistedEstimatedDeliveryDate,
} from "./shiprocketEtdParse.ts";

test("extracts ETD from production tracking_data.etd timestamp without timezone shift", () => {
  const iso = extractShiprocketEstimatedDeliveryDate({
    tracking_data: {
      etd: "2026-12-26 00:00:00",
      shipment_track: [{ edd: "2026-12-26 00:00:00", awb_code: "7D147434823" }],
    },
  });
  assert.equal(iso, "2026-12-26");
});

test("extracts EDD from shipment_track when tracking_data.etd is missing", () => {
  const iso = extractShiprocketEstimatedDeliveryDate({
    tracking_data: {
      shipment_track: [{ edd: "2026-12-28 18:30:00" }],
    },
  });
  assert.equal(iso, "2026-12-28");
});

test("extracts webhook envelope etd date-only", () => {
  assert.equal(extractShiprocketEstimatedDeliveryDate({ etd: "2026-12-26" }), "2026-12-26");
});

test("normalizeShiprocketDateOnly does not shift YYYY-MM-DD via UTC conversion", () => {
  assert.equal(normalizeShiprocketDateOnly("2026-12-26"), "2026-12-26");
  assert.equal(normalizeShiprocketDateOnly("2026-12-26T18:30:00.000Z"), "2026-12-26");
  assert.equal(normalizeShiprocketDateOnly("2026-12-26 00:00:00"), "2026-12-26");
});

test("missing ETD preserves an existing valid date", () => {
  assert.equal(
    resolvePersistedEstimatedDeliveryDate({
      incomingRaw: { tracking_data: { track_status: 1 } },
      previous: "2026-12-26",
    }),
    "2026-12-26",
  );
});

test("invalid ETD does not overwrite a valid stored date", () => {
  assert.equal(
    resolvePersistedEstimatedDeliveryDate({
      incomingRaw: { tracking_data: { etd: "not-a-date" } },
      previous: "2026-12-26",
    }),
    "2026-12-26",
  );
  assert.equal(normalizeShiprocketDateOnly("0000-00-00"), null);
});

test("newer valid estimate replaces previous", () => {
  assert.equal(
    resolvePersistedEstimatedDeliveryDate({
      incomingRaw: { tracking_data: { etd: "2026-12-29 00:00:00" } },
      previous: "2026-12-26",
    }),
    "2026-12-29",
  );
});

test("formatEstimatedDeliveryDateLabel uses long month without fabricating dates", () => {
  assert.equal(formatEstimatedDeliveryDateLabel("2026-12-26"), "26 December 2026");
  assert.equal(formatEstimatedDeliveryDateLabel(null), null);
  assert.equal(AWAITING_COURIER_ESTIMATE, "Awaiting courier estimate");
});
