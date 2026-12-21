/** Read-only label URL resolution from gstore_shipments JSON (admin RPC detail). */

function normalizedHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

/** Mirrors storefront `extractShiprocketLabelUrl` for persisted `label_response` blobs. */
/** Stored `label_response` from Shiprocket when label_created is 0 (e.g. GV-10051). */
export function readShiprocketLabelFailureMessage(labelResponse: unknown): string | null {
  if (!labelResponse || typeof labelResponse !== "object" || Array.isArray(labelResponse)) {
    return null;
  }
  const row = labelResponse as Record<string, unknown>;
  const created = row["label_created"];
  const failed =
    created === 0 || created === false || (typeof created === "number" && created < 1);
  if (!failed) return null;
  const response = row["response"];
  if (typeof response === "string" && response.trim()) {
    return `Shiprocket label error: ${response.trim()}`;
  }
  return "Shiprocket reported label_created = 0 with no message.";
}

export function extractShiprocketLabelUrlFromPayload(raw: unknown): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  const candidates = [row["label_url"], row["file_url"], row["label"], row["pdf_link"], row["data"]];
  for (const c of candidates) {
    if (typeof c === "string" && c.startsWith("http")) return c;
    if (c && typeof c === "object" && !Array.isArray(c)) {
      const inner = c as Record<string, unknown>;
      for (const key of ["label_url", "pdf_url", "url"] as const) {
        const v = inner[key];
        if (typeof v === "string" && v.startsWith("http")) return v;
      }
    }
  }
  return null;
}

export type GstoreLabelDisplayState = {
  url: string | null;
  statusMessage: string;
  canRetry: boolean;
  source: "gvrze_label_url" | "label_response" | null;
};

export function resolveGstoreShippingLabelState(
  shipment: Record<string, unknown> | null | undefined,
  options?: { shiprocketLive?: boolean },
): GstoreLabelDisplayState {
  if (!shipment) {
    return {
      url: null,
      statusMessage: "No shipment record.",
      canRetry: false,
      source: null,
    };
  }

  const raw =
    shipment["raw_last_payload"] && typeof shipment["raw_last_payload"] === "object"
      ? (shipment["raw_last_payload"] as Record<string, unknown>)
      : null;

  const fromGvrze = normalizedHttpUrl(raw?.["gvrze_label_url"]);
  if (fromGvrze) {
    return { url: fromGvrze, statusMessage: "", canRetry: false, source: "gvrze_label_url" };
  }

  const fromLabelResponse = extractShiprocketLabelUrlFromPayload(raw?.["label_response"]);
  if (fromLabelResponse) {
    return { url: fromLabelResponse, statusMessage: "", canRetry: false, source: "label_response" };
  }

  const awb = shipment["awb"];
  const providerShipmentId = shipment["provider_shipment_id"];
  const hasAwb = awb != null && String(awb).trim().length > 0;
  const hasProvider =
    providerShipmentId != null && String(providerShipmentId).trim().length > 0;

  if (!hasAwb || !hasProvider) {
    return {
      url: null,
      statusMessage: "Label is available after AWB assignment and carrier booking.",
      canRetry: false,
      source: null,
    };
  }

  const live = options?.shiprocketLive ?? false;
  const labelResponse = raw?.["label_response"];
  const shiprocketLabelMessage = readShiprocketLabelFailureMessage(labelResponse);
  if (labelResponse) {
    return {
      url: null,
      statusMessage:
        shiprocketLabelMessage ??
        "Label generation ran but Shiprocket returned no downloadable URL.",
      canRetry: live,
      source: null,
    };
  }

  return {
    url: null,
    statusMessage: "Shipping label has not been generated yet.",
    canRetry: live,
    source: null,
  };
}