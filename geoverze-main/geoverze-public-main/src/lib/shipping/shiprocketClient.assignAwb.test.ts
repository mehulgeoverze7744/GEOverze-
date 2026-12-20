import assert from "node:assert/strict";
import test from "node:test";

import {
  assignAwb,
  clearShiprocketTokenCache,
  setShiprocketFetchForTests,
} from "./shiprocketClient.server.ts";

const ASSIGN_OK_BODY = {
  awb_assign_status: 1,
  response: {
    data: {
      courier_company_id: 142,
      awb_code: "321055706540",
      shipment_id: 16090281,
      order_id: 281248157,
      courier_name: "Amazon Surface",
    },
  },
};

test("assignAwb parses successful Shiprocket AWB payload from mocked HTTP", async () => {
  const prevLive = process.env["SHIPROCKET_LIVE_ENABLED"];
  const prevEmail = process.env["SHIPROCKET_EMAIL"];
  const prevPassword = process.env["SHIPROCKET_PASSWORD"];
  process.env["SHIPROCKET_LIVE_ENABLED"] = "true";
  process.env["SHIPROCKET_EMAIL"] = "test@example.com";
  process.env["SHIPROCKET_PASSWORD"] = "secret";
  clearShiprocketTokenCache();

  let assignBody: string | undefined;
  setShiprocketFetchForTests(async (input, init) => {
    const url = String(input);
    if (url.includes("/auth/login")) {
      return new Response(JSON.stringify({ token: "mock-token" }), { status: 200 });
    }
    if (url.includes("/courier/assign/awb")) {
      assignBody = typeof init?.body === "string" ? init.body : undefined;
      return new Response(JSON.stringify(ASSIGN_OK_BODY), { status: 200 });
    }
    return new Response("unexpected", { status: 500 });
  });

  try {
    const result = await assignAwb("16090281");
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.assignment.awbCode, "321055706540");
      assert.equal(result.assignment.courierCompanyId, "142");
      assert.equal(result.assignment.courierName, "Amazon Surface");
    }
    assert.ok(assignBody);
    const parsed = JSON.parse(assignBody!);
    assert.equal(parsed.shipment_id, 16090281);
  } finally {
    setShiprocketFetchForTests(null);
    clearShiprocketTokenCache();
    if (prevLive) process.env["SHIPROCKET_LIVE_ENABLED"] = prevLive;
    else delete process.env["SHIPROCKET_LIVE_ENABLED"];
    if (prevEmail) process.env["SHIPROCKET_EMAIL"] = prevEmail;
    else delete process.env["SHIPROCKET_EMAIL"];
    if (prevPassword) process.env["SHIPROCKET_PASSWORD"] = prevPassword;
    else delete process.env["SHIPROCKET_PASSWORD"];
  }
});

test("assignAwb rejects HTTP 200 failure bodies without awb_code", async () => {
  const prevLive = process.env["SHIPROCKET_LIVE_ENABLED"];
  const prevEmail = process.env["SHIPROCKET_EMAIL"];
  const prevPassword = process.env["SHIPROCKET_PASSWORD"];
  process.env["SHIPROCKET_LIVE_ENABLED"] = "true";
  process.env["SHIPROCKET_EMAIL"] = "test@example.com";
  process.env["SHIPROCKET_PASSWORD"] = "secret";
  clearShiprocketTokenCache();

  setShiprocketFetchForTests(async (input) => {
    const url = String(input);
    if (url.includes("/auth/login")) {
      return new Response(JSON.stringify({ token: "mock-token" }), { status: 200 });
    }
    return new Response(
      JSON.stringify({
        awb_assign_status: 0,
        response: { data: { awb_assign_error: "Courier not available" } },
      }),
      { status: 200 },
    );
  });

  try {
    const result = await assignAwb(16090281);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error.code, "invalid_response");
      assert.match(result.error.message, /Courier not available/i);
    }
  } finally {
    setShiprocketFetchForTests(null);
    clearShiprocketTokenCache();
    if (prevLive) process.env["SHIPROCKET_LIVE_ENABLED"] = prevLive;
    else delete process.env["SHIPROCKET_LIVE_ENABLED"];
    if (prevEmail) process.env["SHIPROCKET_EMAIL"] = prevEmail;
    else delete process.env["SHIPROCKET_EMAIL"];
    if (prevPassword) process.env["SHIPROCKET_PASSWORD"] = prevPassword;
    else delete process.env["SHIPROCKET_PASSWORD"];
  }
});

test("assignAwb surfaces timeout as http_error without inventing an AWB", async () => {
  const prevLive = process.env["SHIPROCKET_LIVE_ENABLED"];
  const prevEmail = process.env["SHIPROCKET_EMAIL"];
  const prevPassword = process.env["SHIPROCKET_PASSWORD"];
  process.env["SHIPROCKET_LIVE_ENABLED"] = "true";
  process.env["SHIPROCKET_EMAIL"] = "test@example.com";
  process.env["SHIPROCKET_PASSWORD"] = "secret";
  clearShiprocketTokenCache();

  setShiprocketFetchForTests(async (input) => {
    const url = String(input);
    if (url.includes("/auth/login")) {
      return new Response(JSON.stringify({ token: "mock-token" }), { status: 200 });
    }
    throw new Error("The operation was aborted");
  });

  try {
    const result = await assignAwb(16090281);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.code, "http_error");
  } finally {
    setShiprocketFetchForTests(null);
    clearShiprocketTokenCache();
    if (prevLive) process.env["SHIPROCKET_LIVE_ENABLED"] = prevLive;
    else delete process.env["SHIPROCKET_LIVE_ENABLED"];
    if (prevEmail) process.env["SHIPROCKET_EMAIL"] = prevEmail;
    else delete process.env["SHIPROCKET_EMAIL"];
    if (prevPassword) process.env["SHIPROCKET_PASSWORD"] = prevPassword;
    else delete process.env["SHIPROCKET_PASSWORD"];
  }
});