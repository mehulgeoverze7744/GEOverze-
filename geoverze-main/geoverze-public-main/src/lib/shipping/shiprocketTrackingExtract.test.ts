import assert from "node:assert/strict";
import test from "node:test";

import { extractShiprocketTrackingUrl, normalizedCarrierTrackingUrl } from "./shiprocketTrackingExtract.server.ts";

test("normalizedCarrierTrackingUrl rejects javascript URLs", () => {
  assert.equal(normalizedCarrierTrackingUrl("javascript:alert(1)"), null);
  assert.equal(normalizedCarrierTrackingUrl("https://track.example/x"), "https://track.example/x");
});

test("extractShiprocketTrackingUrl reads nested response", () => {
  const url = extractShiprocketTrackingUrl({
    response: { tracking_url: "https://carrier.example/awb/1" },
  });
  assert.equal(url, "https://carrier.example/awb/1");
});