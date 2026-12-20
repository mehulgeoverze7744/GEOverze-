import assert from "node:assert/strict";
import test from "node:test";

import { logCarrierWebhookStage } from "./shiprocketWebhookDiagnostics.server.ts";
import { handleShiprocketWebhookRequest } from "./shiprocketWebhookHandler.server.ts";
import {
  SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR,
  buildShiprocketDashboardLiveTestEnvelope,
  buildShiprocketHostingerDashboardInspectionFixture,
  shiprocketDashboardPayloadInspectionDiagnostics,
} from "./shiprocketWebhookPayload.server.ts";

test("inspection diagnostics report scan shape and apidoc fingerprint flags", () => {
  const fixture = buildShiprocketHostingerDashboardInspectionFixture();
  const diag = shiprocketDashboardPayloadInspectionDiagnostics(fixture);

  assert.equal(diag.scansLength, 2);
  assert.equal(diag.scansIsArray, true);
  assert.match(diag.firstScanFieldNames, /activity/);
  assert.match(diag.firstScanFieldNames, /sr-status-label/);
  assert.equal(diag.firstScanMatchesApidocManifestFingerprint, true);
  assert.equal(diag.firstScanMatchesApidocPickupFingerprint, false);
  assert.equal(diag.lastScanMatchesApidocPickupFingerprint, true);
  assert.equal(diag.apidocManifestAndPickupPairMatch, true);
  assert.equal(diag.channelFieldPresent, false);
  assert.equal(diag.channelOrderIdFieldPresent, false);
  assert.equal(diag.hasSrOrderId, true);
  assert.equal(diag.srOrderIdJsonType, "number");
  assert.equal(diag.hasShipmentId, true);
  assert.equal(diag.shipmentIdJsonType, "number");
  assert.equal(diag.hasCurrentStatus, true);
  assert.equal(diag.hasShipmentStatus, true);
});

test("inspection serialized stage log omits sensitive values", () => {
  const fixture = buildShiprocketHostingerDashboardInspectionFixture();
  const inspect = shiprocketDashboardPayloadInspectionDiagnostics(fixture);
  const lines: string[] = [];
  const prev = console.info;
  console.info = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };
  try {
    logCarrierWebhookStage({
      event: "carrier_webhook_stage",
      correlationId: "inspect-test",
      stage: "connectivity_probe",
      authOk: true,
      connectivityProbe: false,
      inspectScansLength: inspect.scansLength,
      inspectFirstScanFieldNames: inspect.firstScanFieldNames,
      inspectApidocManifestAndPickupPairMatch: inspect.apidocManifestAndPickupPairMatch,
      inspectHasAwb: inspect.hasAwb,
      inspectAwbJsonType: inspect.awbJsonType,
    });
  } finally {
    console.info = prev;
  }

  const combined = lines.join("\n");
  assert.equal(combined.includes("78223344556688"), false);
  assert.equal(combined.includes("merchant-order-ref"), false);
  assert.equal(combined.includes("Delhivery"), false);
  assert.equal(combined.includes("Chomu"), false);
  assert.equal(combined.includes('"inspectScansLength":2'), true);
});

test("hostinger inspection fixture is not a connectivity probe but sentinel envelope is", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  const prevUrl = process.env["SUPABASE_URL"];
  const prevKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";
  delete process.env["SUPABASE_URL"];
  delete process.env["SUPABASE_SERVICE_ROLE_KEY"];

  const inspectionRes = await handleShiprocketWebhookRequest({
    rawBody: JSON.stringify(buildShiprocketHostingerDashboardInspectionFixture()),
    headers: { token: "expected-token" },
  });
  assert.equal(inspectionRes.status, 503);
  assert.notEqual(inspectionRes.body.test, true);

  const sentinelRes = await handleShiprocketWebhookRequest({
    rawBody: JSON.stringify(buildShiprocketDashboardLiveTestEnvelope()),
    headers: { token: "expected-token" },
  });
  assert.equal(sentinelRes.status, 200);
  assert.equal(sentinelRes.body.test, true);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  if (prevUrl) process.env["SUPABASE_URL"] = prevUrl;
  if (prevKey) process.env["SUPABASE_SERVICE_ROLE_KEY"] = prevKey;
});

test("duplicate apidoc scan rows fail manifest/pickup pair match", () => {
  const diag = shiprocketDashboardPayloadInspectionDiagnostics({
  ...buildShiprocketHostingerDashboardInspectionFixture(),
    scans: [SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR[0], SHIPROCKET_APIDOC_WEBHOOK_SAMPLE_SCAN_PAIR[0]],
  });
  assert.equal(diag.apidocManifestAndPickupPairMatch, false);
});