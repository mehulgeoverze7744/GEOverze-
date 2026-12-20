/**
 * Monotonic shipment status progression for carrier webhook sync.
 * Prevents delayed/out-of-order tracking events from regressing lifecycle state.
 */

const TERMINAL_STATUSES = new Set(["delivered", "cancelled"]);

/** Higher rank = later in the fulfilment lifecycle. */
export const SHIPMENT_STATUS_RANK: Readonly<Record<string, number>> = {
  failed: 5,
  pending: 10,
  created: 20,
  awb_assigned: 30,
  pickup_scheduled: 40,
  picked_up: 50,
  in_transit: 60,
  exception: 65,
  out_for_delivery: 70,
  delivered: 80,
  cancelled: 85,
};

function rank(status: string | null | undefined): number {
  if (!status) return 0;
  return SHIPMENT_STATUS_RANK[status.toLowerCase()] ?? 0;
}

export function shouldAdvanceShipmentStatus(
  current: string | null | undefined,
  next: string | null | undefined,
): boolean {
  if (!next?.trim()) return false;
  const currentNorm = current?.trim().toLowerCase() ?? "pending";
  const nextNorm = next.trim().toLowerCase();
  if (currentNorm === nextNorm) return false;
  if (TERMINAL_STATUSES.has(currentNorm)) return false;
  if (nextNorm === "exception" || nextNorm === "cancelled") return true;
  return rank(nextNorm) > rank(currentNorm);
}