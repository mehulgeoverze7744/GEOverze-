/**
 * Pure parsers for Shiprocket courier/serviceability responses. Safe to unit-test.
 */

export type ParsedCourierOption = {
  courierCompanyId: number | null;
  courierName: string | null;
  freightCharge: number | null;
  rate: number | null;
  estimatedDeliveryDays: string | null;
  etd: string | null;
};

export type ParsedServiceability = {
  httpStatus: number | null;
  apiStatus: number | null;
  serviceable: boolean;
  courierCount: number;
  couriers: ParsedCourierOption[];
  recommendedCourierCompanyId: number | null;
  apiMessage: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readString(value: unknown): string | null {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function parseCourierRow(row: unknown): ParsedCourierOption | null {
  const record = asRecord(row);
  if (!record) return null;
  const courierName = readString(record["courier_name"]);
  const courierCompanyId = readNumber(record["courier_company_id"]);
  if (!courierName && courierCompanyId === null) return null;
  return {
    courierCompanyId,
    courierName,
    freightCharge: readNumber(record["freight_charge"]),
    rate: readNumber(record["rate"]),
    estimatedDeliveryDays: readString(record["estimated_delivery_days"]),
    etd: readString(record["etd"]),
  };
}

/** Map a successful serviceability JSON body to structured fields (no invented defaults). */
export function parseShiprocketServiceabilityResponse(
  raw: unknown,
  httpStatus?: number | null,
): ParsedServiceability {
  const root = asRecord(raw);
  const data = root ? asRecord(root["data"]) : null;
  const companiesRaw = data?.["available_courier_companies"];
  const couriers = Array.isArray(companiesRaw)
    ? companiesRaw.map(parseCourierRow).filter((row): row is ParsedCourierOption => row !== null)
    : [];

  const apiMessage = readString(root?.["message"]) ?? readString(data?.["message"]);

  return {
    httpStatus: httpStatus ?? null,
    apiStatus: readNumber(root?.["status"]),
    serviceable: couriers.length > 0,
    courierCount: couriers.length,
    couriers,
    recommendedCourierCompanyId: readNumber(data?.["recommended_courier_company_id"]),
    apiMessage,
  };
}

export type PickupPinVerification = {
  configuredPickupPincode: string | null;
  expectedPickupPincode: string;
  matchesExpected: boolean;
};

/** Compare configured pickup PIN against an expected test PIN (env/config only). */
export function verifyConfiguredPickupPincode(input: {
  configuredPickupPincode: string | null | undefined;
  expectedPickupPincode: string;
}): PickupPinVerification {
  const configured = input.configuredPickupPincode?.trim() || null;
  return {
    configuredPickupPincode: configured,
    expectedPickupPincode: input.expectedPickupPincode,
    matchesExpected: configured === input.expectedPickupPincode,
  };
}