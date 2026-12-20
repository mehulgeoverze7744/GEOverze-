/**
 * Pure pipeline step planning for Shiprocket fulfilment (no I/O).
 */

export type ShipmentCarrierSnapshot = {
  shipment_status: string;
  provider_shipment_id: string | null;
  provider_order_id: string | null;
  awb: string | null;
};

export type LivePipelineStep =
  | "create_order"
  | "serviceability"
  | "assign_awb"
  | "generate_label"
  | "schedule_pickup";

export function shipmentRowNeedsCarrierOrderCreate(snapshot: ShipmentCarrierSnapshot): boolean {
  if (snapshot.provider_shipment_id || snapshot.provider_order_id) return false;
  return snapshot.shipment_status === "pending";
}

export function shipmentRowNeedsAwbAssignment(snapshot: ShipmentCarrierSnapshot): boolean {
  if (snapshot.awb?.trim()) return false;
  return Boolean(snapshot.provider_shipment_id);
}

export function shipmentRowNeedsPickup(snapshot: ShipmentCarrierSnapshot): boolean {
  if (!snapshot.awb?.trim()) return false;
  return (
    snapshot.shipment_status === "awb_assigned" ||
    snapshot.shipment_status === "created" ||
    snapshot.shipment_status === "failed"
  );
}

export function planLivePipelineSteps(snapshot: ShipmentCarrierSnapshot): LivePipelineStep[] {
  const steps: LivePipelineStep[] = [];
  if (shipmentRowNeedsCarrierOrderCreate(snapshot)) {
    steps.push("create_order");
  }
  if (shipmentRowNeedsAwbAssignment(snapshot)) {
    steps.push("serviceability", "assign_awb", "generate_label");
  }
  if (shipmentRowNeedsPickup(snapshot)) {
    steps.push("schedule_pickup");
  }
  return steps;
}

/** When a shipment row already exists and a second insert must not run. */
export function activeShipmentBlocksNewRow(snapshot: ShipmentCarrierSnapshot): boolean {
  if (["cancelled", "delivered"].includes(snapshot.shipment_status)) return false;
  if (snapshot.shipment_status === "failed") {
    return Boolean(snapshot.provider_shipment_id || snapshot.provider_order_id);
  }
  return true;
}

/** Duplicate post-payment runs may resume the same row instead of failing eligibility. */
export function existingShipmentBlocksEligibility(snapshot: ShipmentCarrierSnapshot): boolean {
  if (["cancelled", "delivered"].includes(snapshot.shipment_status)) return false;
  if (snapshot.shipment_status === "failed" && !snapshot.provider_shipment_id) return false;
  if (shipmentRowNeedsCarrierOrderCreate(snapshot)) return false;
  if (shipmentRowNeedsAwbAssignment(snapshot)) return false;
  if (shipmentRowNeedsPickup(snapshot)) return false;
  return activeShipmentBlocksNewRow(snapshot);
}

export function findReusableShipmentRow<T extends ShipmentCarrierSnapshot & { id: string }>(
  rows: T[],
): T | null {
  const open = rows.filter((r) => !["cancelled", "delivered"].includes(r.shipment_status));
  if (!open.length) return null;
  open.sort((a, b) => (a.shipment_status === "pending" ? -1 : 1));
  const reusable = open.find(
    (r) =>
      shipmentRowNeedsCarrierOrderCreate(r) ||
      shipmentRowNeedsAwbAssignment(r) ||
      shipmentRowNeedsPickup(r),
  );
  return reusable ?? open[0] ?? null;
}