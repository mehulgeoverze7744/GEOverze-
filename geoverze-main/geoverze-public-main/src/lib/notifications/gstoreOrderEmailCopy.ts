import { gstEnabled } from "../gst/gstEnabled.ts";
import { formatInrPaise } from "../../features/store/lib/gstoreProductPrices.ts";

export type GstoreOrderEmailAmounts = {
  subtotal_minor: number;
  shipping_minor: number;
  tax_minor: number;
  discount_minor: number;
  total_minor: number;
};

export function gstoreOrderEmailAmountLines(order: GstoreOrderEmailAmounts): {
  text: string[];
  html: string[];
} {
  const subtotal = formatInrPaise(Number(order.subtotal_minor));
  const shipping = formatInrPaise(Number(order.shipping_minor));
  const total = formatInrPaise(Number(order.total_minor));
  const discountMinor = Number(order.discount_minor);
  const taxMinor = Number(order.tax_minor);

  const text: string[] = [`Subtotal: ${subtotal}`];
  const html: string[] = [`Subtotal: ${subtotal}`];

  if (gstEnabled() && taxMinor > 0) {
    const gst = formatInrPaise(taxMinor);
    text.push(`GST (included): ${gst}`);
    html.push(`GST (included in prices): ${gst}`);
  }

  text.push(`Shipping: ${shipping}`);
  html.push(`Shipping: ${shipping}`);

  if (discountMinor > 0) {
    const discount = formatInrPaise(discountMinor);
    text.push(`Discount: −${discount}`);
    html.push(`Discount: −${discount}`);
  }

  text.push(`Total paid: ${total}`);
  html.push(`<strong>Total paid: ${total}</strong>`);

  return { text, html };
}
