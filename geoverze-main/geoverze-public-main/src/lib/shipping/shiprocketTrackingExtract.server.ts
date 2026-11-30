/** Extract carrier tracking URLs from Shiprocket API or webhook payloads (no invention). */

export function normalizedCarrierTrackingUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

export function extractShiprocketTrackingUrl(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const direct = [
    obj["tracking_url"],
    obj["track_url"],
    obj["tracking_link"],
    obj["shipment_track_url"],
  ];
  for (const candidate of direct) {
    const url = normalizedCarrierTrackingUrl(candidate);
    if (url) return url;
  }
  const nested =
    obj["response"] && typeof obj["response"] === "object"
      ? (obj["response"] as Record<string, unknown>)
      : null;
  if (nested) {
    const nestedUrl = extractShiprocketTrackingUrl(nested);
    if (nestedUrl) return nestedUrl;
  }
  const trackingData = obj["tracking_data"];
  if (trackingData && typeof trackingData === "object") {
    const td = trackingData as Record<string, unknown>;
    const url = normalizedCarrierTrackingUrl(td["track_url"] ?? td["tracking_url"]);
    if (url) return url;
  }
  return null;
}