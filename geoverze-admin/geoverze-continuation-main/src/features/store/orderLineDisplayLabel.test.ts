import { describe, expect, it } from "vitest";

import type { OrderLine } from "./types";
import {
  PRODUCT_LABEL_UNAVAILABLE,
  formatOrderLineLabel,
  formatOrderLinesSummary,
  formatShipmentDetailItemLabel,
  slugToReadableLabel,
} from "./orderLineDisplayLabel";
import { ORBIT_LEGACY_ORDER_SLUG } from "./gstoreFulfillmentSlug";

const baseLine = (overrides: Partial<OrderLine>): OrderLine => ({
  id: "line-1",
  productId: "tee",
  name: "",
  quantity: 1,
  unitPrice: 10,
  ...overrides,
});

describe("formatOrderLineLabel", () => {
  it("uses verified product name when present", () => {
    expect(formatOrderLineLabel(baseLine({ name: "BLOOM" }))).toBe("BLOOM");
  });

  it("uses product title from shipment detail JSON when name fields differ", () => {
    expect(
      formatShipmentDetailItemLabel({
        product_title: "Orbit Tee",
        product_slug: "orbit-tshirt",
      }),
    ).toBe("Orbit Tee");
  });

  it("falls back to catalogue name from slug when display name missing", () => {
    expect(formatOrderLineLabel(baseLine({ name: "", productSlug: "orbit-tshirt" }))).toBe("ORBIT");
  });

  it("uses readable slug when metadata missing", () => {
    expect(formatOrderLineLabel(baseLine({ name: "", productSlug: "unknown-widget" }))).toBe(
      "Unknown Widget",
    );
  });

  it("shows fallback when metadata is missing", () => {
    expect(formatOrderLineLabel(baseLine({ name: "", productId: "", productSlug: "" }))).toBe(
      PRODUCT_LABEL_UNAVAILABLE,
    );
  });

  it("resolves ORBIT legacy alias for slug-only lines", () => {
    expect(slugToReadableLabel(ORBIT_LEGACY_ORDER_SLUG)).toBe("ORBIT");
  });
});

describe("formatOrderLinesSummary", () => {
  it("joins multiple lines with quantities", () => {
    expect(
      formatOrderLinesSummary([
        baseLine({ name: "BLOOM", quantity: 1 }),
        baseLine({ id: "2", name: "EDEN", quantity: 2 }),
      ]),
    ).toBe("BLOOM ×1, EDEN ×2");
  });

  it("never emits undefined in summary text", () => {
    const summary = formatOrderLinesSummary([baseLine({ name: "", productSlug: "eden", quantity: 1 })]);
    expect(summary).not.toMatch(/undefined/i);
    expect(summary).toContain("×1");
  });
});

describe("formatShipmentDetailItemLabel", () => {
  it("handles malformed RPC item without throwing", () => {
    expect(formatShipmentDetailItemLabel({})).toBe(PRODUCT_LABEL_UNAVAILABLE);
    expect(formatShipmentDetailItemLabel({ product_name: null, quantity: 1 })).toBe(
      PRODUCT_LABEL_UNAVAILABLE,
    );
  });
});