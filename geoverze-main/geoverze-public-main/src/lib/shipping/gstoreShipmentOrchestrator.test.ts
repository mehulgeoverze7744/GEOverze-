import assert from "node:assert/strict";
import test from "node:test";

import { shiprocketLiveEnabled } from "./shiprocketClient.server.ts";

test("createGstoreShipmentIfEligible fails closed without Supabase service credentials", async () => {
  const prevUrl = process.env["SUPABASE_URL"];
  const prevKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  delete process.env["SUPABASE_URL"];
  delete process.env["SUPABASE_SERVICE_ROLE_KEY"];

  const { createGstoreShipmentIfEligible } = await import("./gstoreShipmentOrchestrator.server.ts");
  const result = await createGstoreShipmentIfEligible("00000000-0000-4000-8000-000000000001");
  assert.equal(result.outcome, "error");
  if (result.outcome === "error") {
    assert.match(result.message, /service client unavailable/i);
  }

  if (prevUrl) process.env["SUPABASE_URL"] = prevUrl;
  if (prevKey) process.env["SUPABASE_SERVICE_ROLE_KEY"] = prevKey;
});

test("SHIPROCKET_LIVE_ENABLED remains off by default in test runs", () => {
  const prev = process.env["SHIPROCKET_LIVE_ENABLED"];
  delete process.env["SHIPROCKET_LIVE_ENABLED"];
  assert.equal(shiprocketLiveEnabled(), false);
  if (prev) process.env["SHIPROCKET_LIVE_ENABLED"] = prev;
});