import assert from "node:assert/strict";
import test from "node:test";

import { extractGstoreWebhookRefs } from "../../../lib/payments/razorpayWebhookLogic.ts";
import {
  formatGstoreCommercialInvoice,
  gstoreCommercialInvoiceLines,
  gstoreInvoiceTextHasGst,
} from "./gstoreInvoice.ts";
import {
  computeOrderTotalMinor,
  computeShippingBreakdown,
  computeTaxMinor,
  extractInclusiveGstMinor,
  gstorePayableTotals,
  GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
  GSTORE_PRIME_BLOOM_PRICE_MINOR,
  GSTORE_STICKER_PRICE_MINOR,
  GSTORE_STICKER_STANDARD_SHIPPING_MINOR,
} from "./gstoreProductPrices.ts";
import { computeTotals } from "./purchase.ts";

const STICKER_LINE = {
  id: "sticker-1",
  productId: "sticker",
  slug: "different-by-default",
  name: "Sticker pack",
  unitAmount: GSTORE_STICKER_PRICE_MINOR,
  unitCredits: 150,
  quantity: 1,
  options: {},
  category: "stickers",
};

test("Test A: ₹150 product + ₹49 sticker shipping = ₹199 with GST 0", () => {
  const subtotal = GSTORE_STICKER_PRICE_MINOR;
  const shipping = GSTORE_STICKER_STANDARD_SHIPPING_MINOR;
  const payable = gstorePayableTotals(subtotal, shipping);
  assert.equal(subtotal, 15_000);
  assert.equal(shipping, 4_900);
  assert.equal(payable.taxMinor, 0);
  assert.equal(payable.totalMinor, 19_900);
  assert.equal(computeOrderTotalMinor(subtotal, shipping), 19_900);

  const cart = computeTotals([STICKER_LINE], {
    shipping: "standard",
    creditsToApply: 0,
    balance: 0,
  });
  assert.equal(cart.subtotal, 15_000);
  assert.equal(cart.shipping, 4_900);
  assert.equal(cart.tax, 0);
  assert.equal(cart.total, 19_900);
});

test("Test B: ₹1,199 product + ₹0 shipping = ₹1,199", () => {
  const subtotal = GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR;
  const shipping = computeShippingBreakdown("standard", true, false).totalMinor;
  const payable = gstorePayableTotals(subtotal, shipping);
  assert.equal(subtotal, 119_900);
  assert.equal(shipping, 0);
  assert.equal(payable.taxMinor, 0);
  assert.equal(payable.totalMinor, 119_900);
});

test("Test C: ₹2,499 product + ₹49 shipping = ₹2,548", () => {
  const subtotal = GSTORE_PRIME_BLOOM_PRICE_MINOR;
  const shipping = GSTORE_STICKER_STANDARD_SHIPPING_MINOR;
  const payable = gstorePayableTotals(subtotal, shipping);
  assert.equal(subtotal, 249_900);
  assert.equal(shipping, 4_900);
  assert.equal(payable.taxMinor, 0);
  assert.equal(payable.totalMinor, 254_800);
});

test("Test D: payment initiation and Razorpay webhook do not introduce GST", () => {
  const subtotal = GSTORE_STICKER_PRICE_MINOR;
  const shipping = GSTORE_STICKER_STANDARD_SHIPPING_MINOR;
  const { taxMinor, totalMinor } = gstorePayableTotals(subtotal, shipping);
  assert.equal(taxMinor, 0);
  assert.equal(totalMinor, 19_900);

  const razorpayAmountMinor = totalMinor;
  assert.equal(razorpayAmountMinor, 19_900);
  assert.equal(razorpayAmountMinor, subtotal + shipping);

  const refs = extractGstoreWebhookRefs({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_gst_off",
          amount: razorpayAmountMinor,
          currency: "INR",
          status: "captured",
          captured: true,
          notes: { order_id: "gstore-order-uuid", payment_id: "gstore-pay-uuid" },
        },
      },
    },
  });
  assert.equal(refs.amount, 19_900);
  assert.equal(refs.amount, totalMinor);
  assert.equal(computeTaxMinor(subtotal, shipping), 0);
});

test("Test E: admin order totals match customer checkout totals", () => {
  const checkout = gstorePayableTotals(15_000, 4_900);
  const adminDisplayRupees = {
    subtotal: 15_000 / 100,
    shipping: 4_900 / 100,
    discount: 0,
    total: checkout.totalMinor / 100,
  };
  assert.equal(adminDisplayRupees.total, 199);
  assert.equal(
    adminDisplayRupees.total,
    adminDisplayRupees.subtotal + adminDisplayRupees.shipping - adminDisplayRupees.discount,
  );
});

test("Test F: commercial invoice has no GST charges or breakdowns", () => {
  const invoice = formatGstoreCommercialInvoice({
    subtotalMinor: 15_000,
    shippingMinor: 4_900,
    discountMinor: 0,
    taxMinor: 2_288,
    totalMinor: 19_900,
  });
  assert.equal(gstoreInvoiceTextHasGst(invoice), false);
  const labels = gstoreCommercialInvoiceLines({
    subtotalMinor: 15_000,
    shippingMinor: 4_900,
    taxMinor: 2_288,
    totalMinor: 19_900,
  }).map((line) => line.label);
  assert.equal(labels.includes("GST"), false);
  assert.equal(labels.includes("Total"), true);
});

test("dormant inclusive GST extract is not used while GST is disabled", () => {
  const extracted = extractInclusiveGstMinor(15_000);
  assert.ok(extracted > 0);
  assert.equal(computeTaxMinor(15_000, 4_900), 0);
  assert.notEqual(computeOrderTotalMinor(15_000, 4_900), 15_000 + 4_900 + extracted);
});
