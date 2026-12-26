import assert from "node:assert/strict";
import test from "node:test";

import {
  gstoreCheckoutLogosForGateway,
  gstoreCheckoutPaymentLogos,
} from "./gstoreCheckoutPaymentLogos.ts";

test("card methods show Visa, Mastercard and RuPay", () => {
  const ids = gstoreCheckoutPaymentLogos({ card: true }).map((row) => row.id);
  assert.deepEqual(ids, ["visa", "mastercard", "rupay"]);
});

test("UPI methods include Google Pay, PhonePe and Paytm", () => {
  const ids = gstoreCheckoutPaymentLogos({ upi: true }).map((row) => row.id);
  assert.ok(ids.includes("upi"));
  assert.ok(ids.includes("gpay"));
  assert.ok(ids.includes("phonepe"));
  assert.ok(ids.includes("paytm"));
});

test("credits checkout does not advertise card or UPI logos", () => {
  assert.deepEqual(gstoreCheckoutLogosForGateway("credits"), []);
});

test("Cashfree logos stay on card and UPI only", () => {
  const ids = gstoreCheckoutLogosForGateway("cashfree").map((row) => row.id);
  assert.ok(ids.includes("visa"));
  assert.ok(ids.includes("upi"));
  assert.equal(ids.includes("paytm"), true);
});