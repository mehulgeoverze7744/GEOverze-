/**
 * Date-only estimated delivery from Shiprocket tracking/webhook JSON.
 * Never infers ETD from pickup, order, or transit averages.
 */

const ISO_DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})/;

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/** Normalize a Shiprocket date/timestamp to YYYY-MM-DD without timezone shift. */
export function normalizeShiprocketDateOnly(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const raw = String(value).trim();
  if (!raw) return null;

  const match = ISO_DATE_ONLY.exec(raw);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!isValidYmd(year, month, day)) return null;
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  return null;
}

function readStringField(row: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const normalized = normalizeShiprocketDateOnly(row[key]);
    if (normalized) return normalized;
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/**
 * Extract ETD from tracking API JSON, webhook envelopes, or stored tracking_response.
 * Known production path (GV-10051): tracking_data.etd / tracking_data.shipment_track[0].edd
 */
export function extractShiprocketEstimatedDeliveryDate(raw: unknown): string | null {
  const root = asRecord(raw);
  if (!root) return null;

  const trackingData = asRecord(root["tracking_data"]) ?? root;
  const fromTracking = readStringField(trackingData, [
    "etd",
    "edd",
    "estimated_delivery",
    "estimated_delivery_date",
    "estimated_delivery_date_iso",
  ]);
  if (fromTracking) return fromTracking;

  const tracks = trackingData["shipment_track"];
  if (Array.isArray(tracks) && tracks.length > 0) {
    const first = asRecord(tracks[0]);
    if (first) {
      const fromTrack = readStringField(first, ["edd", "etd", "estimated_delivery_date"]);
      if (fromTrack) return fromTrack;
    }
  }

  const nestedResponse = asRecord(root["tracking_response"]);
  if (nestedResponse) {
    const nested = extractShiprocketEstimatedDeliveryDate(nestedResponse);
    if (nested) return nested;
  }

  const fromRoot = readStringField(root, ["etd", "edd", "estimated_delivery_date"]);
  if (fromRoot) return fromRoot;

  return null;
}

/** Persist incoming ETD when valid; keep previous when missing or invalid. */
export function resolvePersistedEstimatedDeliveryDate(input: {
  incomingRaw: unknown;
  previous?: string | null;
}): string | null {
  const incoming = extractShiprocketEstimatedDeliveryDate(input.incomingRaw);
  if (incoming) return incoming;
  return normalizeShiprocketDateOnly(input.previous) ?? null;
}

/** Customer/admin date-only label, e.g. 26 December 2026. */
export function formatEstimatedDeliveryDateLabel(isoDate: string | null | undefined): string | null {
  const ymd = normalizeShiprocketDateOnly(isoDate);
  if (!ymd) return null;
  const [year, month, day] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export const AWAITING_COURIER_ESTIMATE = "Awaiting courier estimate" as const;
