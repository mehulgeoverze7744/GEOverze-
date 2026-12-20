import assert from "node:assert/strict";
import test from "node:test";

import {
  CARRIER_WEBHOOK_PATHNAMES,
  handleShiprocketWebhookHttpRequest,
  matchesCarrierWebhookRoute,
} from "./shiprocketWebhookHttpHandler.server.ts";
import {
  SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS,
  buildShiprocketDashboardLiveTestEnvelope,
} from "./shiprocketWebhookPayload.server.ts";

const DOWNLOADED_SAMPLE_BODY = {
  awb: Number(SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.awb),
  order_id: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.order_id,
  current_status: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.current_status,
  current_status_id: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.current_status_id,
  shipment_status: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.shipment_status,
  shipment_status_id: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.shipment_status_id,
  channel_order_id: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.channel_order_id,
  channel: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.channel,
  courier_name: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.courier_name,
  scans: Array.from({ length: SHIPROCKET_DOWNLOADED_DOC_SAMPLE_IDENTIFIERS.scansLength }, () => ({})),
};

test("carrier webhook paths include shiprocket and neutral carrier URLs", () => {
  assert.deepEqual(CARRIER_WEBHOOK_PATHNAMES, [
    "/api/webhooks/shiprocket",
    "/api/webhooks/carrier",
  ]);
});

test("matchesCarrierWebhookRoute accepts both POST webhook paths only", () => {
  assert.equal(matchesCarrierWebhookRoute("POST", "/api/webhooks/shiprocket"), true);
  assert.equal(matchesCarrierWebhookRoute("POST", "/api/webhooks/carrier"), true);
  assert.equal(matchesCarrierWebhookRoute("GET", "/api/webhooks/carrier"), false);
  assert.equal(matchesCarrierWebhookRoute("POST", "/api/webhooks/carrier/extra"), false);
  assert.equal(matchesCarrierWebhookRoute("POST", "/api/webhooks/razorpay"), false);
  assert.equal(matchesCarrierWebhookRoute("POST", "/api/webhooks/cashfree"), false);
});

test("handleShiprocketWebhookHttpRequest rejects missing x-api-key", async () => {
  const prev = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { ok: boolean; reason?: string };

  assert.equal(response.status, 401);
  assert.equal(body.reason, "unauthorized");

  if (prev) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prev;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("handleShiprocketWebhookHttpRequest rejects invalid webhook token", async () => {
  const prev = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "x-api-key": "wrong-token", "content-type": "application/json" },
    body: "{}",
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { ok: boolean; reason?: string };

  assert.equal(response.status, 401);
  assert.equal(body.ok, false);
  assert.equal(body.reason, "unauthorized");

  if (prev) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prev;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("shiprocket path accepts x-api-key the same as carrier alias", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const request = new Request("https://gvrze.com/api/webhooks/shiprocket", {
    method: "POST",
    headers: { "x-api-key": "expected-token", "content-type": "application/json" },
    body: JSON.stringify({ test: true }),
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { ok: boolean };
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("handleShiprocketWebhookHttpRequest returns 200 for authenticated test callback", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "x-api-key": "expected-token", "content-type": "application/json" },
    body: JSON.stringify({ test: true }),
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { ok: boolean; test?: boolean };

  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.test, true);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("handleShiprocketWebhookHttpRequest returns 400 for malformed JSON", async () => {
  const prev = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "x-api-key": "expected-token", "content-type": "application/json" },
    body: "{",
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { reason?: string };
  assert.equal(response.status, 400);
  assert.equal(body.reason, "invalid_json");

  if (prev) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prev;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("handleShiprocketWebhookHttpRequest returns 200 JSON for GET reachability probe", async () => {
  const request = new Request("https://gvrze.com/api/webhooks/carrier", { method: "GET" });
  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { ok: boolean; webhook?: boolean; accepts?: string };
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.webhook, true);
  assert.equal(body.accepts, "POST");
});

test("handleShiprocketWebhookHttpRequest returns 200 for HEAD reachability probe", async () => {
  const request = new Request("https://gvrze.com/api/webhooks/carrier", { method: "HEAD" });
  const response = await handleShiprocketWebhookHttpRequest(request);
  assert.equal(response.status, 200);
});

test("handleShiprocketWebhookHttpRequest returns 200 for downloaded sample with numeric awb", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "x-api-key": "expected-token", "content-type": "application/json" },
    body: JSON.stringify(DOWNLOADED_SAMPLE_BODY),
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { ok: boolean; test?: boolean; accepted?: boolean };

  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.test, true);
  assert.equal(body.accepted, true);
  assert.equal(response.headers.get("content-type")?.includes("application/json"), true);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("handleShiprocketWebhookHttpRequest returns 204 for OPTIONS", async () => {
  const request = new Request("https://gvrze.com/api/webhooks/carrier", { method: "OPTIONS" });
  const response = await handleShiprocketWebhookHttpRequest(request);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Allow")?.includes("POST"), true);
});

test("handleShiprocketWebhookHttpRequest accepts dashboard live test with one scan row", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const envelope = buildShiprocketDashboardLiveTestEnvelope();
  const oneScanBody = {
    ...envelope,
    scans: envelope.scans?.slice(0, 1) ?? [],
  };

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "X-Api-Key": "expected-token" },
    body: JSON.stringify(oneScanBody),
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  const body = (await response.json()) as { ok: boolean; test?: boolean };
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.test, true);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("handleShiprocketWebhookHttpRequest parses JSON without Content-Type header", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "x-api-key": "expected-token" },
    body: JSON.stringify({ test: true }),
  });

  const response = await handleShiprocketWebhookHttpRequest(request);
  assert.equal(response.status, 200);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});

test("handleShiprocketWebhookHttpRequest logs missing auth outcome", async () => {
  const prevToken = process.env["SHIPROCKET_WEBHOOK_TOKEN"];
  process.env["SHIPROCKET_WEBHOOK_TOKEN"] = "expected-token";

  const lines: string[] = [];
  const prevLog = console.info;
  console.info = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };

  const request = new Request("https://gvrze.com/api/webhooks/carrier", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });

  try {
    await handleShiprocketWebhookHttpRequest(request);
  } finally {
    console.info = prevLog;
  }

  assert.equal(lines.some((l) => l.includes('"authOutcome":"missing_header"')), true);

  if (prevToken) process.env["SHIPROCKET_WEBHOOK_TOKEN"] = prevToken;
  else delete process.env["SHIPROCKET_WEBHOOK_TOKEN"];
});