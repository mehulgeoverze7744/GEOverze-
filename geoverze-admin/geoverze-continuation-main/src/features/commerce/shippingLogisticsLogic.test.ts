import { describe, expect, it } from "vitest";

import {
  NON_STOREFRONT_SHIPPING_LOGISTICS_SLUGS,
  ORBIT_CANONICAL_FULFILLMENT_SLUG,
  ORBIT_LEGACY_ORDER_SLUG,
  PURCHASABLE_PHYSICAL_SKUS,
  PURCHASABLE_PHYSICAL_SKU_SLUGS,
} from "./shippingLogisticsCatalog";
import {
  assertAdminRpcShape,
  computeLogisticsReady,
  filterShippingLogisticsRows,
  mergeCatalogWithFulfillment,
  missingFulfillmentSlugs,
  shippingLogisticsToCsvRows,
  summarizeShippingLogistics,
  validateFulfillmentMeasurements,
  validateMeasurementValue,
} from "./shippingLogisticsLogic";

/** Mirrored from geoverze-public STOREFRONT_TEES + ACCESSORIES_STICKER_SLUGS. */
const STOREFRONT_PHYSICAL_SHIPPING_SLUGS = [
  "cherry-blossom-tshirt",
  "golden-arc-tshirt",
  "orbit-tshirt",
  "ignite",
  "eden",
  "pace",
  "eclipse",
  "vanta-midnight",
  "vanta-sage",
  "monogram-espresso",
  "monogram-starlight",
  "earthform-obsidian",
  "earthform-umber",
  "flux-crimson",
  "flux-obsidian",
  "vertical-bordeaux",
  "vertical-pacific-teal",
  "different-by-default",
  "off-the-map",
  "main-character-energy",
  "the-random-archive",
] as const;

describe("catalogue listing", () => {
  it("lists 21 live storefront purchasable physical SKUs", () => {
    expect(PURCHASABLE_PHYSICAL_SKUS).toHaveLength(21);
  });

  it("excludes legacy non-storefront and ORBIT order-alias slugs", () => {
    for (const slug of NON_STOREFRONT_SHIPPING_LOGISTICS_SLUGS) {
      expect(PURCHASABLE_PHYSICAL_SKU_SLUGS).not.toContain(slug);
    }
    expect(NON_STOREFRONT_SHIPPING_LOGISTICS_SLUGS).toContain(ORBIT_LEGACY_ORDER_SLUG);
    expect(NON_STOREFRONT_SHIPPING_LOGISTICS_SLUGS).toHaveLength(6);
  });

  it("includes orbit-tshirt exactly once and not new-age-tshirt", () => {
    expect(PURCHASABLE_PHYSICAL_SKU_SLUGS.filter((s) => s === ORBIT_CANONICAL_FULFILLMENT_SLUG)).toHaveLength(
      1,
    );
    expect(PURCHASABLE_PHYSICAL_SKU_SLUGS).not.toContain(ORBIT_LEGACY_ORDER_SLUG);
  });

  it("includes every live storefront physical product slug", () => {
    for (const slug of STOREFRONT_PHYSICAL_SHIPPING_SLUGS) {
      expect(PURCHASABLE_PHYSICAL_SKU_SLUGS).toContain(slug);
    }
    expect(STOREFRONT_PHYSICAL_SHIPPING_SLUGS).toHaveLength(21);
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
    expect(merged).toHaveLength(21);
    const ignite = merged.find((r) => r.slug === "ignite");
    expect(ignite?.name).toBe("IGNITE");
    expect(ignite?.computed_ready).toBe(true);
  });

  it("detects missing fulfillment records", () => {
    expect(missingFulfillmentSlugs([])).toHaveLength(21);
    expect(
      missingFulfillmentSlugs([{ product_slug: "ignite" } as never]),
    ).toHaveLength(20);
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

describe("filters summary and csv", () => {
  it("filters by readiness and search", () => {
    const rows = mergeCatalogWithFulfillment([]);
    const incomplete = filterShippingLogisticsRows(rows, {
      query: "",
      collection: "all",
      readiness: "incomplete",
    });
    expect(incomplete).toHaveLength(21);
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
    expect(summary.totalSkus).toBe(21);
    expect(summary.readyToShip).toBe(1);
    expect(summary.readinessPercent).toBeCloseTo(4.8, 0);
  });

  it("exports csv rows without secrets", () => {
    const rows = mergeCatalogWithFulfillment([]);
    const csv = shippingLogisticsToCsvRows(rows);
    expect(csv[0]?.[1]).toBe(PURCHASABLE_PHYSICAL_SKUS[0]?.slug);
    expect(csv.every((line) => line.length === 12)).toBe(true);
  });
});

describe("catalogue data safety", () => {
  it("does not reference destructive fulfillment cleanup in logistics logic", async () => {
    const source = await import("./shippingLogisticsLogic?raw" as string);
    const text = typeof source.default === "string" ? source.default : "";
    expect(text).not.toMatch(/DELETE\s+FROM/i);
    expect(text).not.toMatch(/TRUNCATE/i);
  });

  it("keeps legacy order slug out of the active merge list", () => {
    const rows = mergeCatalogWithFulfillment([
      {
        product_slug: ORBIT_LEGACY_ORDER_SLUG,
        weight_g: 300,
        length_cm: 30,
        breadth_cm: 22,
        height_cm: 4,
        requires_shipping: true,
        hsn_code: null,
        logistics_ready: true,
        admin_notes: "historical row",
      } as never,
    ]);
    expect(rows.find((r) => r.slug === ORBIT_LEGACY_ORDER_SLUG)).toBeUndefined();
    expect(rows.find((r) => r.slug === ORBIT_CANONICAL_FULFILLMENT_SLUG)).toBeDefined();
  });
});

describe("admin authorization contract", () => {
  it("parses admin RPC array responses", () => {
    const parsed = assertAdminRpcShape([{ product_slug: "ignite" }]);
    expect(parsed).toHaveLength(1);
    expect(() => assertAdminRpcShape({})).toThrow(/array/);
  });
});