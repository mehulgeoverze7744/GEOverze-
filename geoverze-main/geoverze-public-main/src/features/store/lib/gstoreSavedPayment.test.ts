import assert from "node:assert/strict";
import test from "node:test";

import {
  GSTORE_SAVED_PAYMENT_CAPABILITIES,
  gstoreCardNetworkLabel,
  maskGstoreCardLast4,
  parseGstoreCardNetwork,
} from "./gstoreSavedPayment.ts";

test("masks only the last four digits", () => {
  assert.equal(maskGstoreCardLast4("1234"), "****1234");
  assert.equal(maskGstoreCardLast4("****1234"), "****1234");
  assert.equal(maskGstoreCardLast4("12"), "");
});

test("maps provider network names", () => {
  assert.equal(parseGstoreCardNetwork("MasterCard"), "mastercard");
  assert.equal(parseGstoreCardNetwork("VISA"), "visa");
  assert.equal(parseGstoreCardNetwork("RuPay"), "rupay");
  assert.equal(parseGstoreCardNetwork("American Express"), "amex");
  assert.equal(gstoreCardNetworkLabel("mastercard"), "Mastercard");
});

test("does not allow adding a card without a Razorpay charge", () => {
  assert.equal(GSTORE_SAVED_PAYMENT_CAPABILITIES.canAddWithoutCharge, false);
  assert.match(GSTORE_SAVED_PAYMENT_CAPABILITIES.addLimitation, /paid checkout/i);
});
