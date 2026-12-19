import { describe, expect, it } from "vitest";

import {
  ORBIT_ALIAS_SLUG,
  ORBIT_CANONICAL_FULFILLMENT_SLUG,
  PURCHASABLE_PHYSICAL_SKUS,
} from "./shippingLogisticsCatalog";
import {
  assertAdminRpcShape,
  computeLogisticsReady,
  detectOrbitLogisticsMismatch,
  filterShippingLogisticsRows,
  mergeCatalogWithFulfillment,
  missingFulfillmentSlugs,
  shippingLogisticsToCsvRows,
  summarizeShippingLogistics,
  validateFulfillmentMeasurements,
  validateMeasurementValue,
} from "./shippingLogisticsLogic";

describe("catalogue listing", () => {
  it("lists 27 purchasable physical SKUs", () => {
    expect(PURCHASABLE_PHYSICAL_SKUS).toHaveLength(27);
  });

  it("merges RPC rows with catalogue metadata", () => {
    const merged = mergeCatalogWithFulfillment([
      {
        product_slug: "ignite",
        weight_g: 320,
        length_cm: 30,
        breadth_cm: 22,
        height_cm: 4,
        requires_shipping: true,
        hsn_code: null,
        logistics_ready: true,
        admin_notes: "",
      },
    ]);
    expect(merged).toHaveLength(27);
    const ignite = merged.find((r) => r.slug === "ignite");
    expect(ignite?.name).toBe("IGNITE");
    expect(ignite?.computed_ready).toBe(true);
  });

  it("detects missing fulfillment records", () => {
    expect(missingFulfillmentSlugs([])).toHaveLength(27);
    expect(
      missingFulfillmentSlugs([{ product_slug: "ignite" } as never]),
    ).toHaveLength(26);
  });
});

describe("measurements and readiness", () => {
  it("rejects non-positive measurements", () => {
    expect(validateMeasurementValue("weight_g", 0)?.message).toMatch(/positive/);
    expect(validateMeasurementValue("length_cm", -1)?.message).toMatch(/positive/);
    expect(validateMeasurementValue("weight_g", null)).toBeNull();
  });

  it("computes readiness only when all required fields are valid", () => {
    expect(
      computeLogisticsReady({
        requires_shipping: true,
        weight_g: 300,
        length_cm: 30,
        breadth_cm: 22,
        height_cm: 4,
      }),
    ).toBe(true);
    expect(
      computeLogisticsReady({
        requires_shipping: true,
        weight_g: null,
        length_cm: 30,
        breadth_cm: 22,
        height_cm: 4,
      }),
    ).toBe(false);
    expect(validateFulfillmentMeasurements({ weight_g: 0, length_cm: 1, breadth_cm: 1, height_cm: 1 })).toHaveLength(1);
  });

  it("allows incomplete draft measurements in validation", () => {
    expect(
      validateFulfillmentMeasurements({
        weight_g: null,
        length_cm: null,
        breadth_cm: null,
        height_cm: null,
      }),
    ).toHaveLength(0);
  });
});

describe("ORBIT alias handling", () => {
  it("flags mismatched logistics between canonical and legacy slug", () => {
    expect(
      detectOrbitLogisticsMismatch(
        { weight_g: 300, length_cm: 30, breadth_cm: 22, height_cm: 4 },
        { weight_g: 310, length_cm: 30, breadth_cm: 22, height_cm: 4 },
      ),
    ).toBe(true);
    expect(
      detectOrbitLogisticsMismatch(
        { weight_g: 300, length_cm: 30, breadth_cm: 22, height_cm: 4 },
        { weight_g: 300, length_cm: 30, breadth_cm: 22, height_cm: 4 },
      ),
    ).toBe(false);
  });

  it("uses orbit-tshirt as canonical slug constant", () => {
    expect(ORBIT_CANONICAL_FULFILLMENT_SLUG).toBe("orbit-tshirt");
    expect(ORBIT_ALIAS_SLUG).toBe("new-age-tshirt");
  });
});

describe("filters summary and csv", () => {
  it("filters by readiness and search", () => {
    const rows = mergeCatalogWithFulfillment([]);
    const incomplete = filterShippingLogisticsRows(rows, {
      query: "",
      collection: "all",
      readiness: "incomplete",
    });
    expect(incomplete).toHaveLength(27);
    const bloom = filterShippingLogisticsRows(rows, {
      query: "bloom",
      collection: "all",
      readiness: "all",
    });
    expect(bloom).toHaveLength(1);
  });

  it("summarizes readiness metrics", () => {
    const rows = mergeCatalogWithFulfillment([
      {
        product_slug: "cherry-blossom-tshirt",
        weight_g: 5,
        length_cm: 30,
        breadth_cm: 20,
        height_cm: 25,
        requires_shipping: true,
        hsn_code: null,
        logistics_ready: true,
        admin_notes: "",
      },
    ]);
    const summary = summarizeShippingLogistics(rows);
    expect(summary.totalSkus).toBe(27);
    expect(summary.readyToShip).toBe(1);
    expect(summary.readinessPercent).toBeCloseTo(3.7, 0);
  });

  it("exports csv rows without secrets", () => {
    const rows = mergeCatalogWithFulfillment([]);
    const csv = shippingLogisticsToCsvRows(rows);
    expect(csv[0]?.[1]).toBe(PURCHASABLE_PHYSICAL_SKUS[0]?.slug);
    expect(csv.every((line) => line.length === 12)).toBe(true);
  });
});

describe("admin authorization contract", () => {
  it("parses admin RPC array responses", () => {
    const parsed = assertAdminRpcShape([{ product_slug: "ignite" }]);
    expect(parsed).toHaveLength(1);
    expect(() => assertAdminRpcShape({})).toThrow(/array/);
  });
});