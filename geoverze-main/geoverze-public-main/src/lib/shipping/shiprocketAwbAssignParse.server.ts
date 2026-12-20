/**
 * Shiprocket API response parsing (official v1/external shapes).
 * @see POST /courier/assign/awb — awb_assign_status + response.data.*
 * @see POST /orders/create/adhoc — top-level order_id + shipment_id (Shiprocket ids)
 */

import { extractShiprocketTrackingUrl } from "./shiprocketTrackingExtract.server.ts";

export type ParsedAwbAssignment = {
  awbCode: string;
  courierCompanyId: string | null;
  courierName: string | null;
  shiprocketOrderId: string | null;
  shiprocketShipmentId: string | null;
  pickupScheduledDate: string | null;
  trackingUrl: string | null;
};

export type ParseAssignAwbOutcome =
  | { outcome: "assigned"; assignment: ParsedAwbAssignment }
  | { outcome: "processing"; message: string }
  | { outcome: "failed"; message: string };

function readAssignAwbData(raw: Record<string, unknown>): Record<string, unknown> | null {
  const response = raw["response"];
  if (response && typeof response === "object" && !Array.isArray(response)) {
    const data = (response as Record<string, unknown>)["data"];
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
  }
  return null;
}

function assignStatusSucceeded(raw: Record<string, unknown>, data: Record<string, unknown> | null): boolean {
  const status = raw["awb_assign_status"];
  if (status === 1 || status === "1") return true;
  if (raw["success"] === true && data?.["awb_code"] != null) return true;
  return false;
}

function stringField(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  const s = String(value).trim();
  return s === "" ? null : s;
}

/** Parse POST /courier/assign/awb JSON (HTTP 200 body). */
export function parseShiprocketAssignAwbResponse(raw: unknown): ParseAssignAwbOutcome {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { outcome: "failed", message: "AWB assign response was not a JSON object" };
  }
  const body = raw as Record<string, unknown>;
  const data = readAssignAwbData(body);

  const dataError = data?.["awb_assign_error"];
  if (typeof dataError === "string" && dataError.trim()) {
    return { outcome: "failed", message: dataError.trim() };
  }

  const assignStatus = body["awb_assign_status"];
  if (assignStatus === 0 || assignStatus === "0") {
    const msg =
      (typeof body["message"] === "string" && body["message"].trim()) ||
      "Shiprocket awb_assign_status was 0";
    return { outcome: "failed", message: msg };
  }

  if (body["success"] === true && !data?.["awb_code"] && !assignStatusSucceeded(body, data)) {
    const msg =
      (typeof body["message"] === "string" && body["message"].trim()) ||
      "Shiprocket is processing AWB assignment";
    return { outcome: "processing", message: msg };
  }

  if (!assignStatusSucceeded(body, data)) {
    const msg =
      (typeof body["message"] === "string" && body["message"].trim()) ||
      "Shiprocket AWB assignment did not report success";
    return { outcome: "failed", message: msg };
  }

  const awbCode = stringField(data?.["awb_code"]);
  if (!awbCode) {
    return { outcome: "failed", message: "Shiprocket AWB assign succeeded but awb_code was missing" };
  }

  const assignment: ParsedAwbAssignment = {
    awbCode,
    courierCompanyId: stringField(data?.["courier_company_id"]),
    courierName: stringField(data?.["courier_name"]),
    shiprocketOrderId: stringField(data?.["order_id"]),
    shiprocketShipmentId: stringField(data?.["shipment_id"]),
    pickupScheduledDate: stringField(data?.["pickup_scheduled_date"]),
    trackingUrl: extractShiprocketTrackingUrl(body) ?? extractShiprocketTrackingUrl(data),
  };

  return { outcome: "assigned", assignment };
}

export type ParsedCreateAdhocOrder = {
  shiprocketOrderId: string;
  shiprocketShipmentId: string;
};

export function parseShiprocketCreateAdhocResponse(
  raw: unknown,
): { ok: true; ids: ParsedCreateAdhocOrder } | { ok: false; message: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, message: "Create adhoc response was not a JSON object" };
  }
  const body = raw as Record<string, unknown>;
  let orderId = body["order_id"];
  let shipmentId = body["shipment_id"];

  const nested = body["payload"];
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    const p = nested as Record<string, unknown>;
    if (orderId == null) orderId = p["order_id"];
    if (shipmentId == null) shipmentId = p["shipment_id"];
  }

  const shiprocketOrderId = stringField(orderId);
  const shiprocketShipmentId = stringField(shipmentId);
  if (!shiprocketOrderId || !shiprocketShipmentId) {
    return {
      ok: false,
      message: "Create adhoc response missing Shiprocket order_id or shipment_id",
    };
  }
  return { ok: true, ids: { shiprocketOrderId, shiprocketShipmentId } };
}

export type GstoreShipmentAwbRowPatch = {
  shipment_status: "awb_assigned";
  awb: string;
  courier_name: string | null;
  courier_id: string | null;
  tracking_url?: string;
  provider_order_id?: string;
  provider_shipment_id?: string;
  pickup_scheduled_at?: string;
  raw_last_payload: unknown;
  last_error: null;
};

export function buildGstoreShipmentRowPatchFromAwbAssignment(
  assignment: ParsedAwbAssignment,
  rawPayload: unknown,
): GstoreShipmentAwbRowPatch {
  const patch: GstoreShipmentAwbRowPatch = {
    shipment_status: "awb_assigned",
    awb: assignment.awbCode,
    courier_name: assignment.courierName,
    courier_id: assignment.courierCompanyId,
    raw_last_payload: rawPayload,
    last_error: null,
  };
  if (assignment.trackingUrl) patch.tracking_url = assignment.trackingUrl;
  if (assignment.shiprocketOrderId) patch.provider_order_id = assignment.shiprocketOrderId;
  if (assignment.shiprocketShipmentId) patch.provider_shipment_id = assignment.shiprocketShipmentId;
  return patch;
}