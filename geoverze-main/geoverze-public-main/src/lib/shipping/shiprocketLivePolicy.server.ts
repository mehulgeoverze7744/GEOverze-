/**
 * When Shiprocket write APIs may run (server-only).
 * Post-payment automation is gated separately from admin-triggered fulfilment.
 */

import { shiprocketLiveEnabled } from "./shiprocketClient.server.ts";

export type ShiprocketLiveWriteContext = "post_payment" | "admin";

function envTruthy(name: string): boolean {
  return (process.env[name] ?? "").trim().toLowerCase() === "true";
}

/** After pilot verification: set SHIPROCKET_LIVE_AUTOMATE_NEW_ORDERS=true for all new paid orders. */
export function shiprocketLiveAutomateNewOrders(): boolean {
  return envTruthy("SHIPROCKET_LIVE_AUTOMATE_NEW_ORDERS");
}

/** Single-order pilot: UUID of the one Gstore order allowed for automatic post-payment carrier writes. */
export function shiprocketLivePilotOrderId(): string | null {
  const pilot = (process.env["SHIPROCKET_LIVE_PILOT_ORDER_ID"] ?? "").trim();
  return pilot || null;
}

export function shiprocketLiveAutomaticForOrder(orderId: string): boolean {
  if (!shiprocketLiveEnabled()) return false;
  if (shiprocketLiveAutomateNewOrders()) return true;
  const pilot = shiprocketLivePilotOrderId();
  if (!pilot) return false;
  return pilot === orderId.trim();
}

/** Carrier write APIs (orders, AWB, pickup, labels) for a given trigger source. */
export function shiprocketLiveWritesForContext(
  orderId: string,
  context: ShiprocketLiveWriteContext,
): boolean {
  if (!shiprocketLiveEnabled()) return false;
  if (context === "admin") return true;
  return shiprocketLiveAutomaticForOrder(orderId);
}