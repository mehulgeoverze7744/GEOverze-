import assert from "node:assert/strict";
import test from "node:test";

import {
  handleAdminGstoreShippingConfigRequest,
  type AdminGstoreShippingConfigHandlerDeps,
} from "./adminGstoreShippingConfigHandler.server.ts";
import type { AdminAuthResult } from "./adminGstoreShippingAuth.server.ts";

function depsWithAuth(result: AdminAuthResult, live = false): AdminGstoreShippingConfigHandlerDeps {
  return {
    extractBearerToken: (header) => header?.replace(/^Bearer\s+/i, "").trim() ?? null,
    verifyAdminBearerToken: async () => result,
    shiprocketLiveEnabled: () => live,
  };
}

test("GET shipping-config returns 401 when bearer token missing", async () => {
  const response = await handleAdminGstoreShippingConfigRequest(
    new Request("https://gvrze.com/api/admin/gstore/shipping-config", { method: "GET" }),
    depsWithAuth({ ok: false, status: 401, message: "Missing Authorization bearer token" }),
  );
  assert.equal(response.status, 401);
  const body = (await response.json()) as Record<string, unknown>;
  assert.equal(body["ok"], false);
  assert.equal(body["code"], "unauthorized");
});

test("GET shipping-config returns 403 for non-admin session", async () => {
  const response = await handleAdminGstoreShippingConfigRequest(
    new Request("https://gvrze.com/api/admin/gstore/shipping-config", {
      method: "GET",
      headers: { Authorization: "Bearer user.jwt" },
    }),
    depsWithAuth({ ok: false, status: 403, message: "Admin privileges required" }),
  );
  assert.equal(response.status, 403);
  const body = (await response.json()) as Record<string, unknown>;
  assert.equal(body["code"], "forbidden");
});

test("GET shipping-config returns 401 for invalid token", async () => {
  const response = await handleAdminGstoreShippingConfigRequest(
    new Request("https://gvrze.com/api/admin/gstore/shipping-config", {
      method: "GET",
      headers: { Authorization: "Bearer invalid" },
    }),
    depsWithAuth({ ok: false, status: 401, message: "Invalid or expired session" }),
  );
  assert.equal(response.status, 401);
});

test("GET shipping-config returns only live boolean for admin", async () => {
  const response = await handleAdminGstoreShippingConfigRequest(
    new Request("https://gvrze.com/api/admin/gstore/shipping-config", {
      method: "GET",
      headers: { Authorization: "Bearer admin.jwt" },
    }),
    depsWithAuth({ ok: true, userId: "admin-user-id" }, false),
  );
  assert.equal(response.status, 200);
  const body = (await response.json()) as Record<string, unknown>;
  assert.equal(body["ok"], true);
  assert.equal(body["shiprocketLiveEnabled"], false);
  assert.deepEqual(Object.keys(body).sort(), ["ok", "shiprocketLiveEnabled"]);
});

test("GET shipping-config rejects POST", async () => {
  const response = await handleAdminGstoreShippingConfigRequest(
    new Request("https://gvrze.com/api/admin/gstore/shipping-config", {
      method: "POST",
      headers: { Authorization: "Bearer admin.jwt" },
    }),
    depsWithAuth({ ok: true, userId: "admin-user-id" }),
  );
  assert.equal(response.status, 405);
});

test("verifyAdminBearerToken server error path returns fail-closed auth response shape", async () => {
  const response = await handleAdminGstoreShippingConfigRequest(
    new Request("https://gvrze.com/api/admin/gstore/shipping-config", {
      method: "GET",
      headers: { Authorization: "Bearer admin.jwt" },
    }),
    depsWithAuth({ ok: false, status: 403, message: "Server Supabase configuration unavailable" }),
  );
  assert.equal(response.status, 403);
  const body = (await response.json()) as Record<string, unknown>;
  assert.equal(body["ok"], false);
});