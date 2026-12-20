import assert from "node:assert/strict";
import test from "node:test";

import { handleShiprocketWebhookRequest } from "./shiprocketWebhookHandler.server.ts";
import {
  SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR,
  buildShiprocketHostingerDashboardInspectionFixture,
  isShiprocketConnectivityProbe,
} from "./shiprocketWebhookPayload.server.ts";

function buildGenuineDeliveredTrackingEnvelope(): Record<string, unknown> {
  return {
    awb: "GVRZE-REAL-AWB-99887766",
    order_id: "8f2c2b1a-9e4d-4f8a-b2c1-001122334455",
    sr_order_id: 1200345678,
    shipment_id: 9876543210,
    courier_name: "Delhivery Surface",
    current_status: "Delivered",
    current_status_id: 7,
    shipment_status: "DELIVERED",
    shipment_status_id: 7,
    scans: [
      {
        date: "2026-12-18 10:00:00",
        status: "X-DL",
        activity: "Delivered to consignee",
        location: "Bengaluru_South_KA",
        "sr-status": "7",
        "sr-status-label": "DELIVERED",
      },
      {
        date: "2026-12-18 08:30:00",
        status: "X-OFD",
        activity: "Out For Delivery",
        location: "Bengaluru_South_KA",
        "sr-status": "17",
        "sr-status-label": "OUT FOR DELIVERY",
      },
    ],
  };
}

test("genuine delivered tracking is not a connectivity probe", () => {
  assert.equal(isShiprocketConnectivityProbe(buildGenuineDeliveredTrackingEnvelope()), false);
});

test("genuine delivered with apidoc scan rows is still not a connectivity probe after matcher revert", () => {
  const envelope = {
    ...buildGenuineDeliveredTrackingEnvelope(),
    scans: SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR.map((row) => ({ ...row })),
  };
  assert.equal(isShiprocketConnectivityProbe(envelope), false);
});

test("hostinger inspection fixture is not a connectivity probe", () => {
  assert.equal(isShiprocketConnectivityProbe(buildShiprocketHostingerDashboardInspectionFixture()), false);
});

test("genuine delivered uses normal processing not test ack", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";
  delete process.env["SUPABASE_URL"];
  delete process.env["SUPABASE_SERVICE_ROLE_KEY"];

  const res = await handleShiprocketWebhookRequest({
    rawBody: JSON.stringify(buildGenuineDeliveredTrackingEnvelope()),
    headers: { token: "expected-token" },
  });

  assert.equal(res.status, 503);
  assert.notEqual(res.body.test, true);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});