import assert from "node:assert/strict";
import test from "node:test";

import {
  checkServiceability,
  clearShiprocketTokenCache,
  createAdhocOrder,
  probeShiprocketAuthConnectivity,
  probeShiprocketServiceability,
  setShiprocketFetchForTests,
  shiprocketLiveEnabled,
} from "./shiprocketClient.server.ts";

const SERVICEABILITY_FIXTURE = {
  status: 200,
  data: {
    available_courier_companies: [
      {
        courier_company_id: 10,
        courier_name: "Test Courier",
        freight_charge: 62.5,
        rate: 62.5,
        estimated_delivery_days: "3",
        etd: "2026-08-29",
      },
    ],
    recommended_courier_company_id: 10,
  },
};

test("checkServiceability allowed when live mode is disabled (read-only GET)", async () => {
  const prevLive = process.env["SHIPROCKET_LIVE_ENABLED"];
  const prevEmail = process.env["SHIPROCKET_EMAIL"];
  const prevPassword = process.env["SHIPROCKET_PASSWORD"];
  process.env["SHIPROCKET_LIVE_ENABLED"] = "false";
  process.env["SHIPROCKET_EMAIL"] = "test@example.com";
  process.env["SHIPROCKET_PASSWORD"] = "secret";
  clearShiprocketTokenCache();

  let loginCalls = 0;
  setShiprocketFetchForTests(async (input) => {
    const url = String(input);
    if (url.includes("/auth/login")) {
      loginCalls += 1;
      return new Response(JSON.stringify({ token: "serviceability-token" }), { status: 200 });
    }
    if (url.includes("/courier/serviceability")) {
      return new Response(JSON.stringify(SERVICEABILITY_FIXTURE), { status: 200 });
    }
    return new Response("unexpected", { status: 500 });
  });

  const result = await checkServiceability({
    pickupPincode: "400705",
    deliveryPincode: "400702",
    weightKg: 0.5,
    cod: false,
  });

  assert.equal(shiprocketLiveEnabled(), false);
  assert.equal(result.ok, true);
  assert.equal(loginCalls, 1);

  setShiprocketFetchForTests(null);
  clearShiprocketTokenCache();
  if (prevLive) process.env["SHIPROCKET_LIVE_ENABLED"] = prevLive;
  else delete process.env["SHIPROCKET_LIVE_ENABLED"];
  if (prevEmail) process.env["SHIPROCKET_EMAIL"] = prevEmail;
  else delete process.env["SHIPROCKET_EMAIL"];
  if (prevPassword) process.env["SHIPROCKET_PASSWORD"] = prevPassword;
  else delete process.env["SHIPROCKET_PASSWORD"];
});

test("probeShiprocketServiceability surfaces HTTP errors without inventing couriers", async () => {
  const prevLive = process.env["SHIPROCKET_LIVE_ENABLED"];
  const prevEmail = process.env["SHIPROCKET_EMAIL"];
  const prevPassword = process.env["SHIPROCKET_PASSWORD"];
  process.env["SHIPROCKET_LIVE_ENABLED"] = "false";
  process.env["SHIPROCKET_EMAIL"] = "test@example.com";
  process.env["SHIPROCKET_PASSWORD"] = "secret";
  clearShiprocketTokenCache();

  setShiprocketFetchForTests(async (input) => {
    const url = String(input);
    if (url.includes("/auth/login")) {
      return new Response(JSON.stringify({ token: "serviceability-token" }), { status: 200 });
    }
    if (url.includes("/courier/serviceability")) {
      return new Response(JSON.stringify({ message: "Invalid pincode" }), { status: 422 });
    }
    return new Response("unexpected", { status: 500 });
  });

  const probe = await probeShiprocketServiceability({
    pickupPincode: "400705",
    deliveryPincode: "400702",
    weightKg: 0.5,
    cod: false,
  });

  assert.equal(probe.ok, false);
  assert.equal(probe.httpStatus, 422);
  assert.equal(probe.errorCode, "http_error");
  assert.equal(probe.parsed?.serviceable, false);

  setShiprocketFetchForTests(null);
  clearShiprocketTokenCache();
  if (prevLive) process.env["SHIPROCKET_LIVE_ENABLED"] = prevLive;
  else delete process.env["SHIPROCKET_LIVE_ENABLED"];
  if (prevEmail) process.env["SHIPROCKET_EMAIL"] = prevEmail;
  else delete process.env["SHIPROCKET_EMAIL"];
  if (prevPassword) process.env["SHIPROCKET_PASSWORD"] = prevPassword;
  else delete process.env["SHIPROCKET_PASSWORD"];
});

test("probeShiprocketAuthConnectivity reports missing credentials", async () => {
  const prevEmail = process.env["SHIPROCKET_EMAIL"];
  const prevPassword = process.env["SHIPROCKET_PASSWORD"];
  delete process.env["SHIPROCKET_EMAIL"];
  delete process.env["SHIPROCKET_PASSWORD"];
  clearShiprocketTokenCache();

  const probe = await probeShiprocketAuthConnectivity();
  assert.equal(probe.ok, false);
  assert.equal(probe.errorCode, "NOT_CONFIGURED");

  if (prevEmail) process.env["SHIPROCKET_EMAIL"] = prevEmail;
  if (prevPassword) process.env["SHIPROCKET_PASSWORD"] = prevPassword;
});

test("write operations remain blocked when live mode is disabled", async () => {
  const prevLive = process.env["SHIPROCKET_LIVE_ENABLED"];
  process.env["SHIPROCKET_LIVE_ENABLED"] = "false";
  clearShiprocketTokenCache();

  const result = await createAdhocOrder({
    gstoreOrderId: "00000000-0000-4000-8000-000000000001",
    orderNumber: "GVZ-TEST",
    customerName: "Test",
    customerEmail: "test@example.com",
    customerPhone: "9999999999",
    shippingAddress: {
      line1: "Line 1",
      line2: "",
      city: "Mumbai",
      state: "MH",
      pincode: "400702",
      country: "India",
    },
    lines: [{ name: "Tee", sku: "tee", units: 1, selling_price: 100 }],
    subtotalRupee: 100,
    lengthCm: 20,
    breadthCm: 15,
    heightCm: 3,
    weightKg: 0.5,
  });

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "live_disabled");

  if (prevLive) process.env["SHIPROCKET_LIVE_ENABLED"] = prevLive;
  else delete process.env["SHIPROCKET_LIVE_ENABLED"];
});