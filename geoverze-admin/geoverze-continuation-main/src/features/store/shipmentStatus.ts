/** Aligns with storefront active-shipment unique index (excludes failed, cancelled, delivered). */

export const TERMINAL_SHIPMENT_STATUSES = new Set(["failed", "cancelled", "delivered"]);

export const ACTIVE_SHIPMENT_STATUSES = new Set([
  "pending",
  "created",
  "awb_assigned",
  "pickup_scheduled",
  "picked_up",
  "in_transit",
  "out_for_delivery",
  "exception",
]);

export function isActiveShipmentStatus(status: string): boolean {
  return ACTIVE_SHIPMENT_STATUSES.has(status);
}

/** Internal queue row — not booked with a carrier (no AWB / provider ids). */
export function isInternalPendingShipment(input: {
  shipmentStatus: string;
  awb: string | null | undefined;
  providerOrderId?: string | null;
  providerShipmentId?: string | null;
}): boolean {
  if (input.shipmentStatus !== "pending") return false;
  const awb = input.awb?.trim();
  if (awb) return false;
  if (input.providerOrderId?.trim()) return false;
  if (input.providerShipmentId?.trim()) return false;
  return true;
}

export function carrierBookedShipment(shipmentStatus: string): boolean {
  return (
    shipmentStatus === "created" ||
    shipmentStatus === "awb_assigned" ||
    shipmentStatus === "pickup_scheduled" ||
    ACTIVE_SHIPMENT_STATUSES.has(shipmentStatus) && shipmentStatus !== "pending"
  );
}

const ADMIN_PHASE_LABELS: Record<string, string> = {
  pending: "Internal pending",
  created: "Carrier booked",
  awb_assigned: "AWB assigned",
  pickup_scheduled: "Pickup scheduled",
  picked_up: "Picked up",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
  exception: "Exception / return",
};

/** Admin-readable shipment phase (internal pending vs carrier-booked). */
export function formatAdminShipmentPhaseLabel(input: {
  shipmentStatus: string;
  awb: string | null | undefined;
  providerOrderId?: string | null;
  providerShipmentId?: string | null;
}): string {
  if (isInternalPendingShipment(input)) {
    return "Internal pending — shipment booking not sent to carrier";
  }
  const status = input.shipmentStatus?.trim() || "none";
  return ADMIN_PHASE_LABELS[status] ?? status.replace(/_/g, " ");
}