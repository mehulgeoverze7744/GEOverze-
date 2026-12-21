import { gstEnabled } from "@/lib/gst/gstEnabled";

export type GstoreOrderMoneyRow = {
  subtotal_minor: number;
  shipping_minor: number;
  discount_minor: number;
  tax_minor?: number;
  total_minor: number;
};

export type GstoreOrderMoney = {
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
};

/**
 * Admin display amounts. Always uses stored total_minor (amount collected).
 * Never adds tax_minor on top of the customer checkout total.
 */
export function mapGstoreOrderMoney(row: GstoreOrderMoneyRow): GstoreOrderMoney {
  return {
    subtotal: Number(row.subtotal_minor) / 100,
    shipping: Number(row.shipping_minor) / 100,
    discount: Number(row.discount_minor) / 100,
    total: Number(row.total_minor) / 100,
  };
}

export function adminShouldShowGst(): boolean {
  return gstEnabled();
}
