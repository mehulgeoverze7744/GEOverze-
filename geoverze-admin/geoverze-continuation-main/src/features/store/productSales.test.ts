import { describe, expect, it } from "vitest";

import { aggregatePaidProductSales } from "./productSales";

describe("aggregatePaidProductSales", () => {
  it("sums units and GST-inclusive line totals for paid items only", () => {
    const now = new Date("2026-11-30T00:00:00.000Z");
    const map = aggregatePaidProductSales(
      [
        {
          product_slug: "prime-tee",
          quantity: 2,
          unit_price_minor: 299_900,
          line_total_minor: 599_800,
          created_at: "2026-11-10T10:00:00.000Z",
        },
        {
          product_slug: "prime-tee",
          quantity: 1,
          unit_price_minor: 299_900,
          created_at: "2026-10-02T10:00:00.000Z",
        },
      ],
      now,
    );
    const row = map.get("prime-tee");
    expect(row?.unitsSold).toBe(3);
    expect(row?.revenueMinor).toBe(599_800 + 299_900);
  });

  it("does not invent rows for products with no paid lines", () => {
    const map = aggregatePaidProductSales([]);
    expect(map.size).toBe(0);
  });
});
