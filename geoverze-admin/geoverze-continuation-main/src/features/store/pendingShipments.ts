import type { ShippingSummaryRow } from "@/features/store/shipment-types";

import { isInternalPendingShipment } from "./shipmentStatus";

export function filterPendingShipmentSummaries(rows: ShippingSummaryRow[]): ShippingSummaryRow[] {
  return rows.filter((row) => row.shipment_status === "pending" && row.payment_status === "paid");
}

export function formatPendingShipmentProductHint(
  summaries: ShippingSummaryRow[],
  orderId: string,
  lineSummaryByOrderId: Map<string, string>,
): string {
  return lineSummaryByOrderId.get(orderId) ?? "Physical items";
}

export function pendingShipmentOperationalHint(row: ShippingSummaryRow): string {
  if (isInternalPendingShipment({ shipmentStatus: row.shipment_status, awb: row.awb })) {
    return "Internal pending — carrier not booked";
  }
  if (row.awb?.trim()) return "AWB assigned";
  if (row.tracking_available) return "Tracking available";
  return row.shipment_status.replace(/_/g, " ");
}