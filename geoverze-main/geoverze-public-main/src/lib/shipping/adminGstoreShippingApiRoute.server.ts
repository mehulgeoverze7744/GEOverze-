/**
 * Dispatches admin Gstore shipping API routes with CORS for admin.gvrze.com only.
 */

import { handleAdminGstoreShipmentRequest } from "./adminGstoreShipmentHandler.server.ts";
import { handleAdminGstoreShippingConfigRequest } from "./adminGstoreShippingConfigHandler.server.ts";
import {
  ADMIN_GSTORE_SHIPMENT_PATH,
  ADMIN_GSTORE_SHIPPING_CONFIG_PATH,
  handleAdminGstoreShippingCorsPreflight,
  isAdminGstoreShippingApiPath,
  withAdminGstoreShippingCors,
} from "./adminGstoreShippingCors.server.ts";

export async function dispatchAdminGstoreShippingApiRequest(
  request: Request,
  pathname: string,
): Promise<Response> {
  if (!isAdminGstoreShippingApiPath(pathname)) {
    return new Response(JSON.stringify({ ok: false, code: "not_found" }), {
      status: 404,
      headers: { "content-type": "application/json" },
    });
  }

  if (request.method === "OPTIONS") {
    return handleAdminGstoreShippingCorsPreflight(request);
  }

  let response: Response;
  if (request.method === "POST" && pathname === ADMIN_GSTORE_SHIPMENT_PATH) {
    response = await handleAdminGstoreShipmentRequest(request);
  } else if (request.method === "GET" && pathname === ADMIN_GSTORE_SHIPPING_CONFIG_PATH) {
    response = await handleAdminGstoreShippingConfigRequest(request);
  } else {
    response = new Response(JSON.stringify({ ok: false, code: "method_not_allowed" }), {
      status: 405,
      headers: { "content-type": "application/json" },
    });
  }

  return withAdminGstoreShippingCors(request, response);
}