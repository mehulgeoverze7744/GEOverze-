import {
  BLOOM_SLUG,
  BLOOM_SUSPICIOUS_WEIGHT_G,
  PURCHASABLE_PHYSICAL_SKUS,
  catalogMetaForSlug,
  type PurchasablePhysicalSku,
} from "./shippingLogisticsCatalog";

export type FulfillmentMeasurements = {
  weight_g: number | null;
  length_cm: number | null;
  breadth_cm: number | null;
  height_cm: number | null;
};

export type FulfillmentRowDto = FulfillmentMeasurements & {
  product_slug: string;
  requires_shipping: boolean;
  hsn_code: string | null;
  logistics_ready: boolean;
  admin_notes: string;
  created_at?: string;
  updated_at?: string;
};

export type LogisticsReadinessFilter = "all" | "ready" | "incomplete";

export type LogisticsCollectionFilter = "all" | PurchasablePhysicalSku["collection"];

export type MeasurementFieldError = {
  field: keyof FulfillmentMeasurements;
  message: string;
};

/** Positive numeric input when provided (allows null for draft saves). */
export function validateMeasurementValue(
  field: keyof FulfillmentMeasurements,
  value: number | null | undefined,
): MeasurementFieldError | null {
  if (value === null || value === undefined) return null;
  if (!Number.isFinite(value) || value <= 0) {
    return { field, message: "Must be a positive number." };
  }
  return null;
}

export function validateFulfillmentMeasurements(
  input: FulfillmentMeasurements,
): MeasurementFieldError[] {
  const fields: (keyof FulfillmentMeasurements)[] = [
    "weight_g",
    "length_cm",
    "breadth_cm",
    "height_cm",
  ];
  return fields
    .map((field) => validateMeasurementValue(field, input[field]))
    .filter((err): err is MeasurementFieldError => err !== null);
}

/** Mirrors DB trigger on gstore_product_fulfillment. */
export function computeLogisticsReady(input: {
  requires_shipping: boolean;
  weight_g: number | null;
  length_cm: number | null;
  breadth_cm: number | null;
  height_cm: number | null;
}): boolean {
  if (!input.requires_shipping) return true;
  const errors = validateFulfillmentMeasurements(input);
  if (errors.length > 0) return false;
  const { weight_g, length_cm, breadth_cm, height_cm } = input;
  return (
    weight_g !== null &&
    length_cm !== null &&
    breadth_cm !== null &&
    height_cm !== null
  );
}

export function measurementsEqual(a: FulfillmentMeasurements, b: FulfillmentMeasurements): boolean {
  return (
    a.weight_g === b.weight_g &&
    a.length_cm === b.length_cm &&
    a.breadth_cm === b.breadth_cm &&
    a.height_cm === b.height_cm
  );
}

export function detectOrbitLogisticsMismatch(
  canonical: FulfillmentMeasurements | null,
  alias: FulfillmentMeasurements | null,
): boolean {
  if (!canonical || !alias) return false;
  const canonicalAny = Object.values(canonical).some((v) => v !== null);
  const aliasAny = Object.values(alias).some((v) => v !== null);
  if (!canonicalAny && !aliasAny) return false;
  return !measurementsEqual(canonical, alias);
}

export function bloomNeedsPhysicalVerification(weight_g: number | null): boolean {
  return weight_g === BLOOM_SUSPICIOUS_WEIGHT_G;
}

export type ShippingLogisticsRow = PurchasablePhysicalSku &
  FulfillmentRowDto & {
    computed_ready: boolean;
    bloom_verify_flag: boolean;
    missing_weight: boolean;
    missing_dimensions: boolean;
  };

export function mergeCatalogWithFulfillment(
  fulfillmentRows: FulfillmentRowDto[],
): ShippingLogisticsRow[] {
  const bySlug = new Map(fulfillmentRows.map((row) => [row.product_slug, row]));

  return PURCHASABLE_PHYSICAL_SKUS.map((meta) => {
    const row = bySlug.get(meta.slug);
    const weight_g = row?.weight_g ?? null;
    const length_cm = row?.length_cm ?? null;
    const breadth_cm = row?.breadth_cm ?? null;
    const height_cm = row?.height_cm ?? null;
    const requires_shipping = row?.requires_shipping ?? true;
    const computed_ready = computeLogisticsReady({
      requires_shipping,
      weight_g,
      length_cm,
      breadth_cm,
      height_cm,
    });
    const missing_weight = weight_g === null;
    const missing_dimensions =
      length_cm === null || breadth_cm === null || height_cm === null;

    return {
      ...meta,
      product_slug: meta.slug,
      requires_shipping,
      weight_g,
      length_cm,
      breadth_cm,
      height_cm,
      hsn_code: row?.hsn_code ?? null,
      logistics_ready: row?.logistics_ready ?? false,
      admin_notes: row?.admin_notes ?? "",
      created_at: row?.created_at,
      updated_at: row?.updated_at,
      computed_ready,
      bloom_verify_flag: meta.slug === BLOOM_SLUG && bloomNeedsPhysicalVerification(weight_g),
      missing_weight,
      missing_dimensions,
    };
  });
}

export function filterShippingLogisticsRows(
  rows: ShippingLogisticsRow[],
  input: {
    query: string;
    collection: LogisticsCollectionFilter;
    readiness: LogisticsReadinessFilter;
  },
): ShippingLogisticsRow[] {
  const q = input.query.trim().toLowerCase();
  return rows.filter((row) => {
    if (input.collection !== "all" && row.collection !== input.collection) return false;
    if (input.readiness === "ready" && !row.computed_ready) return false;
    if (input.readiness === "incomplete" && row.computed_ready) return false;
    if (!q) return true;
    return (
      row.name.toLowerCase().includes(q) ||
      row.slug.toLowerCase().includes(q) ||
      row.collection.toLowerCase().includes(q)
    );
  });
}

export type ShippingLogisticsSummary = {
  totalSkus: number;
  completeRecords: number;
  incompleteRecords: number;
  readyToShip: number;
  missingWeight: number;
  missingDimensions: number;
  readinessPercent: number;
};

export function summarizeShippingLogistics(rows: ShippingLogisticsRow[]): ShippingLogisticsSummary {
  const totalSkus = rows.length;
  const readyToShip = rows.filter((r) => r.computed_ready).length;
  const missingWeight = rows.filter((r) => r.missing_weight).length;
  const missingDimensions = rows.filter((r) => r.missing_dimensions).length;
  const completeRecords = readyToShip;
  const incompleteRecords = totalSkus - readyToShip;
  const readinessPercent = totalSkus === 0 ? 0 : Math.round((readyToShip / totalSkus) * 1000) / 10;

  return {
    totalSkus,
    completeRecords,
    incompleteRecords,
    readyToShip,
    missingWeight,
    missingDimensions,
    readinessPercent,
  };
}

export function shippingLogisticsCsvHeaders(): string[] {
  return [
    "product_name",
    "product_slug",
    "collection",
    "variants",
    "weight_g",
    "length_cm",
    "breadth_cm",
    "height_cm",
    "hsn_code",
    "logistics_ready",
    "requires_physical_verification",
    "updated_at",
  ];
}

export function shippingLogisticsToCsvRows(rows: ShippingLogisticsRow[]): string[][] {
  return rows.map((row) => [
    row.name,
    row.slug,
    row.collection,
    row.variantsLabel,
    row.weight_g === null ? "" : String(row.weight_g),
    row.length_cm === null ? "" : String(row.length_cm),
    row.breadth_cm === null ? "" : String(row.breadth_cm),
    row.height_cm === null ? "" : String(row.height_cm),
    row.hsn_code ?? "",
    row.computed_ready ? "yes" : "no",
    row.bloom_verify_flag ? "yes" : "no",
    row.updated_at ?? "",
  ]);
}

export function missingFulfillmentSlugs(fulfillmentRows: FulfillmentRowDto[]): string[] {
  const present = new Set(fulfillmentRows.map((r) => r.product_slug));
  return PURCHASABLE_PHYSICAL_SKUS.filter((meta) => !present.has(meta.slug)).map((m) => m.slug);
}

/** RPC name checked in integration; auth enforced server-side via require_admin. */
export const SHIPPING_LOGISTICS_LIST_RPC = "admin_list_gstore_shipping_logistics_catalog" as const;

export function assertAdminRpcShape(data: unknown): FulfillmentRowDto[] {
  if (!Array.isArray(data)) {
    throw new Error("Expected logistics catalog array from admin RPC.");
  }
  return data as FulfillmentRowDto[];
}