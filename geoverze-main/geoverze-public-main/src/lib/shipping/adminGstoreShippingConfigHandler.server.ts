/**
 * GET /api/admin/gstore/shipping-config — read-only Shiprocket mode for admin UI.
 */

import {
  extractBearerToken,
  verifyAdminBearerToken,
  type AdminAuthResult,
} from "./adminGstoreShippingAuth.server.ts";
import { shiprocketLiveEnabled } from "./shiprocketClient.server.ts";

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export type AdminGstoreShippingConfigHandlerDeps = {
  extractBearerToken: (headerValue: string | null) => string | null;
  verifyAdminBearerToken: (token: string | null) => Promise<AdminAuthResult>;
  shiprocketLiveEnabled: () => boolean;
};

const defaultDeps: AdminGstoreShippingConfigHandlerDeps = {
  extractBearerToken,
  verifyAdminBearerToken,
  shiprocketLiveEnabled,
};

export async function handleAdminGstoreShippingConfigRequest(
  request: Request,
  deps: AdminGstoreShippingConfigHandlerDeps = defaultDeps,
): Promise<Response> {
  if (request.method !== "GET") {
    return json(405, { ok: false, code: "method_not_allowed" });
  }

  const token = deps.extractBearerToken(request.headers.get("Authorization"));
  const auth = await deps.verifyAdminBearerToken(token);
  if (!auth.ok) {
    return json(auth.status, {
      ok: false,
      code: auth.status === 401 ? "unauthorized" : "forbidden",
      message: auth.message,
    });
  }

  return json(200, {
    ok: true,
    shiprocketLiveEnabled: deps.shiprocketLiveEnabled(),
  });
}