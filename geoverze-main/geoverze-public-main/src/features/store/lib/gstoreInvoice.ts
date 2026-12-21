import { gstEnabled } from "../../../lib/gst/gstEnabled.ts";
import { formatInrPaise } from "./gstoreProductPrices.ts";

export type GstoreInvoiceAmounts = {
  subtotalMinor: number;
  shippingMinor: number;
  discountMinor?: number;
  taxMinor?: number;
  totalMinor: number;
};

export type GstoreInvoiceLine = {
  label: string;
  amountMinor: number;
};

const GST_TOKEN = /\b(GST|CGST|SGST|IGST)\b/i;

/** True when copy contains a GST / tax-split token. */
export function gstoreInvoiceTextHasGst(text: string): boolean {
  return GST_TOKEN.test(text);
}

/**
 * Commercial invoice lines for a Gstore order.
 * While GST_ENABLED is false, GST is omitted entirely — even if taxMinor is stored.
 * Payable total is never total + tax.
 */
export function gstoreCommercialInvoiceLines(order: GstoreInvoiceAmounts): GstoreInvoiceLine[] {
  const lines: GstoreInvoiceLine[] = [
    { label: "Subtotal", amountMinor: order.subtotalMinor },
    { label: "Shipping", amountMinor: order.shippingMinor },
  ];
  const discount = order.discountMinor ?? 0;
  if (discount > 0) {
    lines.push({ label: "Discount", amountMinor: -discount });
  }
  if (gstEnabled() && (order.taxMinor ?? 0) > 0) {
    lines.push({ label: "GST", amountMinor: order.taxMinor ?? 0 });
  }
  lines.push({ label: "Total", amountMinor: order.totalMinor });
  return lines;
}

export function formatGstoreCommercialInvoice(order: GstoreInvoiceAmounts): string {
  return gstoreCommercialInvoiceLines(order)
    .map((line) => `${line.label}: ${formatInrPaise(line.amountMinor)}`)
    .join("\n");
}
