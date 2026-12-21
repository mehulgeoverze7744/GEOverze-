import { describe, expect, it } from "vitest";

import { gstEnabled, parseGstEnabledFlag } from "@/lib/gst/gstEnabled";
import { formatGstoreCommercialInvoice, gstoreInvoiceTextHasGst } from "./gstoreInvoice";
import { mapGstoreOrderMoney } from "./gstoreOrderTotals";

describe("admin Gstore totals without GST", () => {
  it("Test E: admin totals match customer checkout ₹150 + ₹49 = ₹199", () => {
    const mapped = mapGstoreOrderMoney({
      subtotal_minor: 15_000,
      shipping_minor: 4_900,
      discount_minor: 0,
      tax_minor: 0,
      total_minor: 19_900,
    });
    expect(mapped.subtotal).toBe(150);
    expect(mapped.shipping).toBe(49);
    expect(mapped.total).toBe(199);
    expect(mapped.total).toBe(mapped.subtotal + mapped.shipping - mapped.discount);
  });

  it("does not add stored tax_minor onto the collected total", () => {
    const mapped = mapGstoreOrderMoney({
      subtotal_minor: 15_000,
      shipping_minor: 4_900,
      discount_minor: 0,
      tax_minor: 2_288,
      total_minor: 19_900,
    });
    expect(mapped.total).toBe(199);
    expect(mapped.total).not.toBe(199 + 22.88);
  });

  it("GST_ENABLED defaults off", () => {
    expect(parseGstEnabledFlag(undefined)).toBe(false);
    expect(gstEnabled()).toBe(false);
  });
});

describe("admin commercial invoice", () => {
  it("Test F: generated invoice has no GST charges or breakdowns", () => {
    const text = formatGstoreCommercialInvoice({
      subtotalMinor: 15_000,
      shippingMinor: 4_900,
      taxMinor: 2_288,
      totalMinor: 19_900,
    });
    expect(gstoreInvoiceTextHasGst(text)).toBe(false);
    expect(text).toContain("Total");
    expect(text).not.toMatch(/\bGST\b/i);
  });
});
