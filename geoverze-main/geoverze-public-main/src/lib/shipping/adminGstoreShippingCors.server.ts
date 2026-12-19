/**
 * CORS for admin dashboard → storefront Gstore shipping API routes only.
 */

export const GVRZE_ADMIN_ORIGIN = "https://admin.gvrze.com" as const;

export const ADMIN_GSTORE_SHIPPING_CONFIG_PATH = "/api/admin/gstore/shipping-config" as const;
export const ADMIN_GSTORE_SHIPMENT_PATH = "/api/admin/gstore/shipment" as const;

const ADMIN_GSTORE_SHIPPING_PATHS = new Set<string>([
  ADMIN_GSTORE_SHIPPING_CONFIG_PATH,
  ADMIN_GSTORE_SHIPMENT_PATH,
]);

const ALLOWED_CORS_METHODS = "GET, POST, OPTIONS";
const ALLOWED_CORS_HEADERS = "Authorization, Content-Type";

export function isAdminGstoreShippingApiPath(pathname: string): boolean {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return ADMIN_GSTORE_SHIPPING_PATHS.has(normalized);
}

export function readRequestOrigin(request: Request): string | null {
  const origin = request.headers.get("Origin")?.trim();
  return origin || null;
}

export function isAllowedAdminOrigin(origin: string | null): origin is typeof GVRZE_ADMIN_ORIGIN {
  return origin === GVRZE_ADMIN_ORIGIN;
}

export function corsHeadersForAllowedAdmin(): HeadersInit {
  return {
    "Access-Control-Allow-Origin": GVRZE_ADMIN_ORIGIN,
    "Access-Control-Allow-Methods": ALLOWED_CORS_METHODS,
    "Access-Control-Allow-Headers": ALLOWED_CORS_HEADERS,
    Vary: "Origin",
  };
}

/** Browser preflight for admin shipping APIs. */
export function handleAdminGstoreShippingCorsPreflight(request: Request): Response {
  if (request.method !== "OPTIONS") {
    return new Response(JSON.stringify({ ok: false, code: "method_not_allowed" }), {
      status: 405,
      headers: { "content-type": "application/json" },
    });
  }

  if (!isAllowedAdminOrigin(readRequestOrigin(request))) {
    return new Response(null, { status: 403 });
  }

  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeadersForAllowedAdmin(),
      "Access-Control-Max-Age": "86400",
    },
  });
}

/** Attach CORS headers to a handler response when the browser sent an allowed Origin. */
export function withAdminGstoreShippingCors(request: Request, response: Response): Response {
  const origin = readRequestOrigin(request);
  if (!isAllowedAdminOrigin(origin)) {
    return response;
  }

  const headers = new Headers(response.headers);
  const cors = corsHeadersForAllowedAdmin();
  for (const [key, value] of Object.entries(cors)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}