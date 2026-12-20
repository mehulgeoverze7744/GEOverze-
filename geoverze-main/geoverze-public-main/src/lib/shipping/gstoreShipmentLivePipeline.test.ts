import assert from "node:assert/strict";
import test from "node:test";

import { continueGstoreShipmentLivePipeline } from "./gstoreShipmentLivePipeline.server.ts";

test("pipeline is a no-op without live writes for post_payment context", async () => {
  const prev = process.env["SHIPROCKET_LIVE_ENABLED"];
  delete process.env["SHIPROCKET_LIVE_ENABLED"];
  try {
    const result = await continueGstoreShipmentLivePipeline("ord-1", "post_payment");
    assert.equal(result.ok, true);
    assert.equal(result.code, "live_writes_skipped");
  } finally {
    if (prev) process.env["SHIPROCKET_LIVE_ENABLED"] = prev;
  }
});