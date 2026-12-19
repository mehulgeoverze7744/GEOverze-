/**
 * Webhook ingress policy for Gstore post-payment fulfilment scheduling.
 * Documents Node vs Supabase Edge capabilities (Phase 4B.1).
 */

export const GVRZE_RAZORPAY_NODE_WEBHOOK_URL = "https://gvrze.com/api/webhooks/razorpay" as const;
export const GVRZE_CASHFREE_NODE_WEBHOOK_URL = "https://gvrze.com/api/webhooks/cashfree" as const;

/** Supabase Edge unified Razorpay handler (repo: supabase/functions/razorpay-webhook). */
export function razorpayEdgeWebhookUrl(projectRef: string): string {
  return `https://${projectRef}.supabase.co/functions/v1/razorpay-webhook`;
}

/** Legacy Gstore-only Edge handler (repo: supabase/functions/gstore-razorpay-webhook). */
export function razorpayLegacyGstoreEdgeWebhookUrl(projectRef: string): string {
  return `https://${projectRef}.supabase.co/functions/v1/gstore-razorpay-webhook`;
}

export type RazorpayIngressTarget = "hostinger_node" | "supabase_edge" | "dual_registered";

export function nodeRazorpayHandlerSchedulesGstoreShipment(): boolean {
  return true;
}

export function edgeRazorpayHandlerSchedulesGstoreShipment(): boolean {
  return false;
}

export function cashfreeNodeHandlerSchedulesGstoreShipment(): boolean {
  return true;
}

/**
 * Option A — recommended when production can point Razorpay at Hostinger.
 * Single verified ingress; idempotency via claim_payment_webhook_event at Node.
 */
export function recommendsDirectHostingerRazorpayIngress(target: RazorpayIngressTarget): boolean {
  return target === "hostinger_node";
}

export type InternalForwardAuthResult =
  | { ok: true }
  | { ok: false; code: "missing_config" | "missing_header" | "invalid_secret" };

/** Option B — shared secret for Edge → app internal forward (not implemented yet). */
export function verifyInternalGstoreWebhookForwardSecret(input: {
  configuredSecret: string | null | undefined;
  headerSecret: string | null | undefined;
}): InternalForwardAuthResult {
  const configured = input.configuredSecret?.trim() ?? "";
  const header = input.headerSecret?.trim() ?? "";
  if (!configured) return { ok: false, code: "missing_config" };
  if (!header) return { ok: false, code: "missing_header" };
  if (configured.length !== header.length) return { ok: false, code: "invalid_secret" };
  let mismatch = 0;
  for (let i = 0; i < configured.length; i++) {
    mismatch |= configured.charCodeAt(i) ^ header.charCodeAt(i);
  }
  return mismatch === 0 ? { ok: true } : { ok: false, code: "invalid_secret" };
}

export type ForwardRetryClass = "retry" | "no_retry";

/** Classify forward transport failures for Edge retry behaviour (design only). */
export function classifyForwardTransportFailure(input: {
  httpStatus: number | null;
  timedOut: boolean;
}): ForwardRetryClass {
  if (input.timedOut) return "retry";
  if (input.httpStatus === null) return "retry";
  if (input.httpStatus === 401 || input.httpStatus === 403) return "no_retry";
  if (input.httpStatus >= 500) return "retry";
  if (input.httpStatus >= 400) return "no_retry";
  return "retry";
}

export function mustAvoidDualRazorpayProcessing(target: RazorpayIngressTarget): boolean {
  return target === "dual_registered";
}