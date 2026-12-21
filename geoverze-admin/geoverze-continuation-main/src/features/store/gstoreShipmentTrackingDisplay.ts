/** Admin display helpers for stored tracking fields (no API calls). */

function normalizedHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

/** Mirrors storefront `extractShiprocketTrackingUrl` for optional raw_last_payload fallback. */
export function extractShiprocketTrackingUrlFromPayload(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  for (const key of ["tracking_url", "track_url", "tracking_link", "shipment_track_url"]) {
    const url = normalizedHttpUrl(obj[key]);
    if (url) return url;
  }
  const trackingData = obj["tracking_data"];
  if (trackingData && typeof trackingData === "object") {
    const td = trackingData as Record<string, unknown>;
    const nested = normalizedHttpUrl(td["track_url"] ?? td["tracking_url"]);
    if (nested) return nested;
  }
  return null;
}

export function resolveGstoreTrackingUrl(
  shipment: Record<string, unknown> | null | undefined,
): string | null {
  if (!shipment) return null;
  const column = normalizedHttpUrl(shipment["tracking_url"]);
  if (column) return column;
  const raw = shipment["raw_last_payload"];
  return extractShiprocketTrackingUrlFromPayload(raw);
}

const PRE_TRANSIT_WITH_AWB = new Set([
  "pending",
  "created",
  "awb_assigned",
  "pickup_scheduled",
]);

export function formatAdminLastTrackingEvent(input: {
  shipmentStatus: string;
  awb: string | null | undefined;
  lastTrackingEvent: unknown;
}): string {
  const event =
    input.lastTrackingEvent != null ? String(input.lastTrackingEvent).trim() : "";
  if (event) return event;

  const awb = input.awb?.trim();
  if (awb && PRE_TRANSIT_WITH_AWB.has(input.shipmentStatus)) {
    return "Awaiting first courier scan";
  }

  return "—";
}