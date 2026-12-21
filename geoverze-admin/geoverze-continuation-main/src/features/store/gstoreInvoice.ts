import { gstEnabled } from "@/lib/gst/gstEnabled";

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

export function gstoreInvoiceTextHasGst(text: string): boolean {
  return GST_TOKEN.test(text);
}

function formatInrPaise(paise: number): string {
  const rupees = paise / 100;
  return rupees.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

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
