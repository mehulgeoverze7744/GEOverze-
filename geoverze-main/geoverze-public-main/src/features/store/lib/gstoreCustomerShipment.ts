/**
 * Customer-safe shipment snapshot helpers (no provider secrets or raw webhook payloads).
 */

import type { GstoreShipmentSnapshot } from "./gstoreOrderShipment";

export type GstoreCustomerShipmentEvent = {
  id: string;
  status: string | null;
  description: string | null;
  occurred_at: string;
};

export type GstoreCustomerShipmentDetail = GstoreShipmentSnapshot & {
  last_tracking_event: string | null;
  tracking_events: GstoreCustomerShipmentEvent[];
};

function isInternalPendingSnapshot(shipment: GstoreShipmentSnapshot | null | undefined): boolean {
  if (!shipment) return false;
  if (shipment.shipment_status !== "pending") return false;
  return !shipment.awb?.trim();
}

export function isInternalPendingCustomerShipment(
  shipment: GstoreShipmentSnapshot | null | undefined,
): boolean {
  return isInternalPendingSnapshot(shipment);
}

export function isCarrierBookedCustomerShipment(
  shipment: GstoreShipmentSnapshot | null | undefined,
): boolean {
  if (!shipment?.shipment_status) return false;
  const status = shipment.shipment_status;
  if (isInternalPendingSnapshot(shipment)) return false;
  if (status === "created" || status === "awb_assigned" || status === "pickup_scheduled") return true;
  if (status === "picked_up" || status === "in_transit" || status === "out_for_delivery") return true;
  if (status === "delivered") return true;
  if (Boolean(shipment.awb?.trim())) return true;
  return false;
}

export function mapCustomerShipmentEvents(
  rows: Array<{
    id: string;
    status?: string | null;
    event_description?: string | null;
    event_timestamp?: string | null;
    created_at?: string | null;
  }>,
): GstoreCustomerShipmentEvent[] {
  return rows.map((row) => ({
    id: row.id,
    status: row.status?.trim() || null,
    description: row.event_description?.trim() || null,
    occurred_at: row.event_timestamp?.trim() || row.created_at?.trim() || new Date(0).toISOString(),
  }));
}