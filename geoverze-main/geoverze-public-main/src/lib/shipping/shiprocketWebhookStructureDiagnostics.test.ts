import assert from "node:assert/strict";
import test from "node:test";

import { logCarrierWebhookPayloadShape } from "./shiprocketWebhookDiagnostics.server.ts";
import {
  buildShiprocketDashboardLiveTestEnvelope,
  isShiprocketConnectivityProbe,
  shiprocketWebhookEnvelopeStructureDiagnostics,
} from "./shiprocketWebhookPayload.server.ts";
import { handleShiprocketWebhookRequest } from "./shiprocketWebhookHandler.server.ts";

test("structure diagnostics expose types and scan field names only", () => {
  const envelope = buildShiprocketDashboardLiveTestEnvelope();
  const shape = shiprocketWebhookEnvelopeStructureDiagnostics(envelope);

  assert.equal(shape.hasAwb, true);
  assert.equal(shape.awbJsonType, "string");
  assert.equal(shape.hasOrderId, true);
  assert.equal(shape.scansLength, 2);
  assert.equal(shape.hasTestBoolean, false);
  assert.equal(shape.hasWebhookTestBoolean, false);
  assert.match(shape.firstScanFieldNames, /activity/);
  assert.match(shape.firstScanFieldNames, /sr-status-label/);

  const lines: string[] = [];
  const prev = console.info;
  console.info = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };
  try {
    logCarrierWebhookPayloadShape({ correlationId: "shape-test", shape });
  } finally {
    console.info = prev;
  }

  const combined = lines.join("\n");
  assert.equal(combined.includes("81112233445566"), false);
  assert.equal(combined.includes("shiprocket-dashboard-live-test"), false);
  assert.equal(combined.includes("Delhivery"), false);
  assert.equal(combined.includes("carrier_webhook_payload_shape"), true);
  assert.equal(combined.includes('"scansLength":2'), true);
});

test("dashboard live shape is a connectivity probe and returns 200 without database", async () => {
  const envelope = buildShiprocketDashboardLiveTestEnvelope();
  assert.equal(isShiprocketConnectivityProbe(envelope), true);

  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  const prevUrl = process.env["SUPABASE_URL"];
  const prevKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";
  delete process.env["SUPABASE_URL"];
  delete process.env["SUPABASE_SERVICE_ROLE_KEY"];

  const res = await handleShiprocketWebhookRequest({
    rawBody: JSON.stringify(envelope),
    headers: { token: "expected-token" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.test, true);
  assert.equal(res.body.accepted, true);
  assert.equal(res.ackCategory, "dashboard_live_test");

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  if (prevUrl) process.env["SUPABASE_URL"] = prevUrl;
  if (prevKey) process.env["SUPABASE_SERVICE_ROLE_KEY"] = prevKey;
});