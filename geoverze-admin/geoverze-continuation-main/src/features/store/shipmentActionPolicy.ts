import type { GstoreShipmentAction } from "@/features/store/shipment-types";

import { isActiveShipmentStatus } from "./shipmentStatus";

export type ShipmentActionDecision = {
  allowed: boolean;
  reason: string;
};

export function hasActiveGstoreShipment(shipmentStatus: string): boolean {
  if (!shipmentStatus || shipmentStatus === "none") return false;
  return isActiveShipmentStatus(shipmentStatus);
}

export function getShipmentActionDecision(input: {
  action: GstoreShipmentAction;
  paymentStatus: string;
  shipmentStatus: string;
  logisticsIncomplete: boolean;
  shiprocketLiveEnabled: boolean;
  hasProviderShipmentId?: boolean;
  hasAwb?: boolean;
}): ShipmentActionDecision {
  const {
    action,
    paymentStatus,
    shipmentStatus,
    logisticsIncomplete,
    shiprocketLiveEnabled,
    hasProviderShipmentId,
    hasAwb,
  } = input;

  const active = hasActiveGstoreShipment(shipmentStatus);
  const failed = shipmentStatus === "failed";
  const paid = paymentStatus === "paid";

  if (action === "check_serviceability") {
    if (!paid) return { allowed: false, reason: "Order must be paid before checking serviceability." };
    return { allowed: true, reason: "Read-only courier serviceability probe." };
  }

  if (action === "create_shipment") {
    if (!paid) return { allowed: false, reason: "Order is not paid." };
    if (logisticsIncomplete) {
      return { allowed: false, reason: "Weight and dimensions are incomplete for one or more items." };
    }
    if (active) {
      return {
        allowed: false,
        reason: "An active shipment record already exists for this order.",
      };
    }
    return {
      allowed: true,
      reason: shiprocketLiveEnabled
        ? "Creates a Shiprocket order and may assign AWB when serviceability succeeds."
        : "Creates or confirms an internal pending shipment only (live mode is off).",
    };
  }

  if (action === "retry_shipment") {
    if (!paid) return { allowed: false, reason: "Order is not paid." };
    if (!failed) {
      return {
        allowed: false,
        reason: "Retry is only available when the latest shipment status is failed.",
      };
    }
    return {
      allowed: true,
      reason: shiprocketLiveEnabled
        ? "Retries carrier booking for the failed shipment."
        : "Re-evaluates eligibility and keeps shipment internal while live mode is off.",
    };
  }

  const liveWriteActions: GstoreShipmentAction[] = [
    "assign_awb",
    "schedule_pickup",
    "refresh_tracking",
  ];
  if (liveWriteActions.includes(action)) {
    if (!shiprocketLiveEnabled) {
      return {
        allowed: false,
        reason: "Shiprocket live mode is off — carrier AWB, pickup and tracking are disabled.",
      };
    }
    if (!paid) return { allowed: false, reason: "Order is not paid." };
    if (!active && shipmentStatus === "none") {
      return { allowed: false, reason: "No shipment record exists for this order." };
    }
    if (action === "assign_awb" || action === "schedule_pickup") {
      if (shipmentStatus === "pending" && !hasProviderShipmentId) {
        return {
          allowed: false,
          reason: "Shiprocket has not accepted this order yet — create the carrier shipment first.",
        };
      }
    }
    if (action === "refresh_tracking" && !hasAwb) {
      return { allowed: false, reason: "AWB is required before refreshing tracking." };
    }
    return { allowed: true, reason: "" };
  }

  return { allowed: false, reason: "Unknown action." };
}