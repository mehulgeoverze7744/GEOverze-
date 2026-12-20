/**
 * Fire-and-forget Gstore shipment scheduling after payment success.
 * Never throws to callers — payment fulfilment must not depend on shipment rows.
 */

import { continueGstoreShipmentLivePipeline } from "./gstoreShipmentLivePipeline.server.ts";
import {
  createGstoreShipmentIfEligible,
  type ShipmentOrchestrationResult,
} from "./gstoreShipmentOrchestrator.server.ts";
import { shiprocketLiveAutomaticForOrder } from "./shiprocketLivePolicy.server.ts";

export function shouldRunPostPaymentGstoreEffects(params: {
  paymentOutcome: "success" | "failed";
  gstoreOrderId: string | null | undefined;
}): boolean {
  return params.paymentOutcome === "success" && Boolean(params.gstoreOrderId?.trim());
}

export function logGstoreShipmentScheduleResult(
  orderId: string,
  result: ShipmentOrchestrationResult,
): void {
  switch (result.outcome) {
    case "eligible_pending":
    case "created":
      console.info(
        "[gstore-shipment-schedule]",
        orderId,
        result.outcome,
        result.shipmentId,
        "liveApi" in result && result.liveApi ? "live" : "offline",
      );
      break;
    case "ineligible":
      console.info("[gstore-shipment-schedule]", orderId, "ineligible", result.code, result.detail ?? "");
      break;
    case "error":
      console.error("[gstore-shipment-schedule]", orderId, "error", result.message);
      break;
    default:
      break;
  }
}

export async function runGstoreShipmentScheduleForPaidOrder(orderId: string): Promise<void> {
  const trimmed = orderId?.trim();
  if (!trimmed) return;
  const result = await createGstoreShipmentIfEligible(trimmed, "post_payment");
  logGstoreShipmentScheduleResult(trimmed, result);
  if (shiprocketLiveAutomaticForOrder(trimmed)) {
    const pipeline = await continueGstoreShipmentLivePipeline(trimmed, "post_payment");
    if (!pipeline.ok) {
      console.error(
        "[gstore-shipment-schedule]",
        trimmed,
        "live_pipeline",
        pipeline.code,
        pipeline.message ?? "",
      );
    } else if (pipeline.stepsRun?.length) {
      console.info("[gstore-shipment-schedule]", trimmed, "live_pipeline", pipeline.code, pipeline.stepsRun.join(","));
    }
  }
}

export function scheduleGstoreShipmentAfterPaidOrder(orderId: string): void {
  void runGstoreShipmentScheduleForPaidOrder(orderId).catch((error) => {
    console.error(
      "[gstore-shipment-schedule]",
      orderId,
      error instanceof Error ? error.message : error,
    );
  });
}

/** Customer emails + idempotent internal shipment row when eligible. */
export function schedulePaidGstoreOrderPostPaymentEffects(orderId: string): void {
  void import("../notifications/commerceNotifications.server.ts").then((mod) => {
    mod.schedulePaidGstoreOrderNotifications(orderId);
  });
  scheduleGstoreShipmentAfterPaidOrder(orderId);
}