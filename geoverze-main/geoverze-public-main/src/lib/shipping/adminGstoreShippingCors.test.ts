import assert from "node:assert/strict";
import test from "node:test";

import {
  GVRZE_ADMIN_ORIGIN,
  ADMIN_GSTORE_SHIPMENT_PATH,
  ADMIN_GSTORE_SHIPPING_CONFIG_PATH,
  corsHeadersForAllowedAdmin,
  handleAdminGstoreShippingCorsPreflight,
  isAdminGstoreShippingApiPath,
  isAllowedAdminOrigin,
  withAdminGstoreShippingCors,
} from "./adminGstoreShippingCors.server.ts";
import {
  handleAdminGstoreShippingConfigRequest,
  type AdminGstoreShippingConfigHandlerDeps,
} from "./adminGstoreShippingConfigHandler.server.ts";
import { dispatchAdminGstoreShippingApiRequest } from "./adminGstoreShippingApiRoute.server.ts";
import type { AdminAuthResult } from "./adminGstoreShippingAuth.server.ts";

test("isAdminGstoreShippingApiPath matches only shipping admin routes", () => {
  assert.equal(isAdminGstoreShippingApiPath(ADMIN_GSTORE_SHIPMENT_PATH), true);
  assert.equal(isAdminGstoreShippingApiPath(ADMIN_GSTORE_SHIPPING_CONFIG_PATH), true);
  assert.equal(isAdminGstoreShippingApiPath("/api/webhooks/razorpay"), false);
});

test("OPTIONS preflight allows only admin.gvrze.com", () => {
  const allowed = handleAdminGstoreShippingCorsPreflight(
    new Request(`https://gvrze.com${ADMIN_GSTORE_SHIPPING_CONFIG_PATH}`, {
      method: "OPTIONS",
      headers: { Origin: GVRZE_ADMIN_ORIGIN, "Access-Control-Request-Method": "GET" },
    }),
  );
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), GVRZE_ADMIN_ORIGIN);
  assert.equal(allowed.headers.get("Access-Control-Allow-Methods"), "GET, POST, OPTIONS");
  assert.match(allowed.headers.get("Access-Control-Allow-Headers") ?? "", /Authorization/);

  const rejected = handleAdminGstoreShippingCorsPreflight(
    new Request(`https://gvrze.com${ADMIN_GSTORE_SHIPPING_CONFIG_PATH}`, {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "GET" },
    }),
  );
  assert.equal(rejected.status, 403);
  assert.equal(rejected.headers.get("Access-Control-Allow-Origin"), null);
});

test("withAdminGstoreShippingCors omits ACAO for disallowed origins", () => {
  const base = new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
  const wrapped = withAdminGstoreShippingCors(
    new Request(`https://gvrze.com${ADMIN_GSTORE_SHIPPING_CONFIG_PATH}`, {
      headers: { Origin: "https://evil.example" },
    }),
    base,
  );
  assert.equal(wrapped.headers.get("Access-Control-Allow-Origin"), null);

  const allowed = withAdminGstoreShippingCors(
    new Request(`https://gvrze.com${ADMIN_GSTORE_SHIPPING_CONFIG_PATH}`, {
      headers: { Origin: GVRZE_ADMIN_ORIGIN },
    }),
    base,
  );
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), GVRZE_ADMIN_ORIGIN);
});

test("cors headers do not include Allow-Credentials", () => {
  const headers = corsHeadersForAllowedAdmin() as Record<string, string>;
  assert.equal(headers["Access-Control-Allow-Credentials"], undefined);
  assert.equal(isAllowedAdminOrigin(GVRZE_ADMIN_ORIGIN), true);
  assert.equal(isAllowedAdminOrigin("https://gvrze.com"), false);
});

test("handler responses stay without CORS until dispatch wrapper applies them", async () => {
  const deps: AdminGstoreShippingConfigHandlerDeps = {
    extractBearerToken: (h) => h?.replace(/^Bearer\s+/i, "").trim() ?? null,
    verifyAdminBearerToken: async (): Promise<AdminAuthResult> => ({
      ok: true,
      userId: "admin-1",
    }),
    shiprocketLiveEnabled: () => false,
  };
  const request = new Request(`https://gvrze.com${ADMIN_GSTORE_SHIPPING_CONFIG_PATH}`, {
    method: "GET",
    headers: { Authorization: "Bearer admin.jwt", Origin: GVRZE_ADMIN_ORIGIN },
  });
  const direct = await handleAdminGstoreShippingConfigRequest(request, deps);
  assert.equal(direct.headers.get("Access-Control-Allow-Origin"), null);

  const wrapped = withAdminGstoreShippingCors(request, direct);
  assert.equal(wrapped.status, 200);
  assert.equal(wrapped.headers.get("Access-Control-Allow-Origin"), GVRZE_ADMIN_ORIGIN);
});

test("dispatch returns 401 without auth and still applies CORS for allowed Origin", async () => {
  const response = await dispatchAdminGstoreShippingApiRequest(
    new Request(`https://gvrze.com${ADMIN_GSTORE_SHIPPING_CONFIG_PATH}`, {
      method: "GET",
      headers: { Origin: GVRZE_ADMIN_ORIGIN },
    }),
    ADMIN_GSTORE_SHIPPING_CONFIG_PATH,
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), GVRZE_ADMIN_ORIGIN);
});

test("dispatch POST shipment rejects missing auth", async () => {
  const response = await dispatchAdminGstoreShippingApiRequest(
    new Request(`https://gvrze.com${ADMIN_GSTORE_SHIPMENT_PATH}`, {
      method: "POST",
      headers: {
        Origin: GVRZE_ADMIN_ORIGIN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ orderId: "x", action: "check_serviceability" }),
    }),
    ADMIN_GSTORE_SHIPMENT_PATH,
  );
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), GVRZE_ADMIN_ORIGIN);
});