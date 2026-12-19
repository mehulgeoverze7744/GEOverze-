import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      // Host canonicalization (gvrze.com vs www) is owned by Vercel Domains.
      // Do not 301/308 hosts here — a second layer fights Vercel's apex/www
      // redirect and produces ERR_TOO_MANY_REDIRECTS.
      const url = new URL(request.url);
      const pathname =
        url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
      if (pathname === "/geostore" || pathname.startsWith("/geostore/")) {
        const { rewriteLegacyGeostoreLocation } = await import(
          "./features/store/lib/gstoreStorefrontPath.ts"
        );
        const location = rewriteLegacyGeostoreLocation({
          pathname: url.pathname,
          search: url.search,
          hash: url.hash,
        });
        return new Response(null, {
          status: 308,
          headers: { Location: location },
        });
      }
      if (request.method === "POST" && pathname === "/api/webhooks/cashfree") {
        const { handleCashfreeWebhookRequest } =
          await import("./lib/payments/cashfreeWebhookHandler");
        return handleCashfreeWebhookRequest(request);
      }
      if (request.method === "POST" && pathname === "/api/webhooks/razorpay") {
        const { handleRazorpayWebhookRequest } =
          await import("./lib/payments/razorpayWebhookHandler");
        return handleRazorpayWebhookRequest(request);
      }
      if (request.method === "POST" && pathname === "/api/internal/membership-webhook-email") {
        const { handleMembershipWebhookEmailRequest } = await import(
          "./lib/payments/membershipWebhookEmailHandler.server"
        );
        return handleMembershipWebhookEmailRequest(request);
      }
      if (request.method === "POST" && pathname === "/api/webhooks/resend") {
        const { handleResendWebhookRequest } =
          await import("./lib/notifications/resendWebhookHandler.server");
        return handleResendWebhookRequest(request);
      }
      // Paths must match CARRIER_WEBHOOK_PATHNAMES in shiprocketWebhookHttpHandler.server.ts
      if (
        request.method === "POST" &&
        (pathname === "/api/webhooks/shiprocket" || pathname === "/api/webhooks/carrier")
      ) {
        try {
          const { handleShiprocketWebhookHttpRequest } =
            await import("./lib/shipping/shiprocketWebhookHttpHandler.server.ts");
          return await handleShiprocketWebhookHttpRequest(request);
        } catch (error) {
          const message = error instanceof Error ? error.message : "unknown_error";
          console.error("[shiprocket-webhook] route error", message);
          return new Response(
            JSON.stringify({ ok: false, reason: "internal_error", retryable: true }),
            { status: 503, headers: { "content-type": "application/json" } },
          );
        }
      }
      if (
        pathname === "/api/admin/gstore/shipment" ||
        pathname === "/api/admin/gstore/shipping-config"
      ) {
        const { dispatchAdminGstoreShippingApiRequest } = await import(
          "./lib/shipping/adminGstoreShippingApiRoute.server.ts"
        );
        return dispatchAdminGstoreShippingApiRequest(request, pathname);
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
