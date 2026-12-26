/**
 * Checkout maths and the placeholder purchase call.
 *
 * `placeOrder` is deliberately the only place that mutates the ledger, so
 * swapping in a real payment provider later touches this module alone.
 */
import type { CartLine } from "@/stores/cartStore";

import type { Order, OrderLine } from "../data/orders";
import {
  cartHasGstoreStickerSlugs,
  computeShippingBreakdown,
  gstoreDeliveryEstimateLabel,
} from "./gstoreProductPrices.ts";

export const SHIPPING_METHODS = [
  { id: "standard", label: "Standard Delivery — FREE", note: gstoreDeliveryEstimateLabel("standard"), amount: 0 },
  { id: "express", label: "Express Delivery — ₹150", note: gstoreDeliveryEstimateLabel("express"), amount: 150 },
] as const;

export type ShippingMethodId = (typeof SHIPPING_METHODS)[number]["id"];

/** Dormant exclusive-add rate. Unused while GST_ENABLED is false. */
export const TAX_RATE = 0.08;

export type Totals = {
  /** Money value of cash-priced lines, in minor units. */
  subtotal: number;
  shipping: number;
  /** Sticker flat shipping portion (paise), when applicable. */
  stickerShipping: number;
  tax: number;
  /** Money discount from applying credits, in minor units. */
  creditDiscount: number;
  total: number;
  /** Credits required outright (credits-only lines). */
  creditsDue: number;
  /** Credits spent to offset cash lines. */
  creditsApplied: number;
  /** True when anything in the basket has to ship. */
  needsShipping: boolean;
};

/** Placeholder unit for future Gstore credit checkout — not a cash value. */
export const CREDIT_UNIT_VALUE = 1;

export function lineMoney(line: CartLine): number {
  return (line.unitAmount ?? 0) * line.quantity;
}

export function lineCredits(line: CartLine): number {
  return (line.unitCredits ?? 0) * line.quantity;
}

export function computeTotals(
  lines: readonly CartLine[],
  options: {
    shipping: ShippingMethodId;
    /** Credits the shopper is willing to spend on cash lines. */
    creditsToApply: number;
    balance: number;
  },
): Totals {
  const cashLines = lines.filter((l) => l.unitAmount !== null);
  const creditOnly = lines.filter((l) => l.unitAmount === null);

  const subtotal = cashLines.reduce((n, l) => n + lineMoney(l), 0);
  const creditsDue = creditOnly.reduce((n, l) => n + lineCredits(l), 0);
  const needsShipping = cashLines.some((l) => l.category !== "" && isPhysical(l.category));
  const hasStickers = cartHasGstoreStickerSlugs(cashLines.map((l) => l.slug));
  const shippingBreakdown =
    needsShipping && subtotal > 0
      ? computeShippingBreakdown(options.shipping, true, hasStickers)
      : { stickerShippingMinor: 0, deliverySurchargeMinor: 0, totalMinor: 0 };
  const shipping = shippingBreakdown.totalMinor;
  const stickerShipping = shippingBreakdown.stickerShippingMinor;
  const tax = 0;

  const spendable = Math.max(0, options.balance - creditsDue);
  const creditsApplied = Math.max(0, Math.min(options.creditsToApply, spendable, subtotal));
  const creditDiscount = creditsApplied * CREDIT_UNIT_VALUE;

  return {
    subtotal,
    shipping,
    stickerShipping,
    tax,
    creditDiscount,
    total: Math.max(0, subtotal + shipping - creditDiscount),
    creditsDue,
    creditsApplied,
    needsShipping,
  };
}

const PHYSICAL_CATEGORIES = [
  "tshirts",
  "hoodies",
  "caps",
  "mugs",
  "stickers",
  "posters",
  "accessories",
];

export function isPhysical(category: string): boolean {
  return PHYSICAL_CATEGORIES.includes(category);
}

let counter = 0;

/** Builds an order from a basket. No network call — the ledger is local. */
export function buildOrder(
  lines: readonly CartLine[],
  totals: Totals,
  shipping: ShippingMethodId,
): Order {
  counter += 1;
  const orderLines: OrderLine[] = lines.map((line) => ({
    slug: line.slug,
    name: line.name,
    quantity: line.quantity,
    amount: lineMoney(line),
    credits: line.unitAmount === null ? lineCredits(line) : 0,
    options: line.options,
  }));

  const method = SHIPPING_METHODS.find((m) => m.id === shipping);

  return {
    id: `GV-${25_000 + counter + Math.floor(Math.random() * 400)}`,
    placedAt: new Date().toISOString().slice(0, 10),
    status: totals.needsShipping ? "processing" : "unlocked",
    lines: orderLines,
    total: totals.total,
    credits: totals.creditsDue + totals.creditsApplied,
    shipping: totals.needsShipping ? (method?.label ?? "Standard") : null,
    tracking: totals.needsShipping ? `GVX-${Math.floor(1000 + Math.random() * 8999)}-0001` : null,
  };
}

/** Slugs that should be marked as owned immediately after purchase. */
export function unlockableSlugs(lines: readonly CartLine[]): string[] {
  return lines.filter((l) => !isPhysical(l.category)).map((l) => l.slug);
}
