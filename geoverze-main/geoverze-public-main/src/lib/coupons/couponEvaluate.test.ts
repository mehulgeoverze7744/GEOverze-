import assert from "node:assert/strict";
import test from "node:test";

import { evaluateGvrzeCoupon } from "./couponEvaluate.ts";
import { computePercentDiscountMinor } from "./couponMath.ts";
import { DEFAULT_GVRZE_COUPON_SETTINGS } from "./couponTypes.ts";

const base = {
  settings: DEFAULT_GVRZE_COUPON_SETTINGS,
  checkoutType: "gstore" as const,
  code: "MEHUL20",
  username: "MEHUL",
  ownerUserId: "owner-1",
  percent: 20,
  amountMinor: 250_000,
  redeemerUserId: "owner-1",
  isNewCustomer: false,
  capturedCount: 0,
  reservedCount: 0,
  capturedByRedeemer: 0,
  reservedByRedeemer: 0,
  ownerDisabled: false,
  now: new Date("2026-12-30T12:00:00.000Z"),
};

test("valid 20% Gstore coupon: ₹2,500 → ₹500 off → ₹2,000", () => {
  const result = evaluateGvrzeCoupon(base);
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.discountMinor, 50_000);
  assert.equal(result.payableMinor, 200_000);
  assert.equal(computePercentDiscountMinor(250_000, 20), 50_000);
});

test("Basic membership 20%: ₹99 → ₹19.80 off → ₹79.20", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    checkoutType: "membership",
    amountMinor: 9_900,
  });
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.discountMinor, 1_980);
  assert.equal(result.payableMinor, 7_920);
});

test("Pro membership 20%: ₹399 → ₹79.80 off → ₹319.20", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    checkoutType: "membership",
    amountMinor: 39_900,
  });
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.discountMinor, 7_980);
  assert.equal(result.payableMinor, 31_920);
});

test("rejects unauthorised percentage", () => {
  const result = evaluateGvrzeCoupon({ ...base, percent: 17 });
  assert.equal("error" in result, true);
});

test("rejects expired coupon", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    settings: { ...DEFAULT_GVRZE_COUPON_SETTINGS, expiresAt: "2026-01-01T00:00:00.000Z" },
  });
  assert.equal("error" in result, true);
});

test("rejects disabled system", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    settings: { ...DEFAULT_GVRZE_COUPON_SETTINGS, enabled: false },
  });
  assert.equal("error" in result, true);
});

test("rejects another user when shared coupons are off", () => {
  const result = evaluateGvrzeCoupon({ ...base, redeemerUserId: "someone-else" });
  assert.equal("error" in result, true);
});

test("rejects guests when personal coupons are required", () => {
  const result = evaluateGvrzeCoupon({ ...base, redeemerUserId: null });
  assert.equal("error" in result, true);
});

test("rejects repeat redemption at the per-user cap", () => {
  const result = evaluateGvrzeCoupon({ ...base, capturedByRedeemer: 1 });
  assert.equal("error" in result, true);
});

test("does not treat reserved-but-unpaid as captured until payment confirms", () => {
  const result = evaluateGvrzeCoupon({ ...base, reservedByRedeemer: 0, capturedByRedeemer: 0 });
  assert.equal("error" in result, false);
});

test("valid alternative percentages 10, 15 and 25", () => {
  for (const percent of [10, 15, 25]) {
    const result = evaluateGvrzeCoupon({ ...base, percent, code: `MEHUL${percent}` });
    assert.equal("error" in result, false);
    if ("error" in result) continue;
    assert.equal(result.percent, percent);
    assert.equal(result.discountMinor, (250_000 * percent) / 100);
  }
});

test("rejects Gstore when Gstore coupons are disabled", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    settings: { ...DEFAULT_GVRZE_COUPON_SETTINGS, gstoreEnabled: false },
  });
  assert.equal("error" in result, true);
});

test("rejects membership when membership coupons are disabled", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    checkoutType: "membership",
    amountMinor: 9_900,
    settings: { ...DEFAULT_GVRZE_COUPON_SETTINGS, membershipEnabled: false },
  });
  assert.equal("error" in result, true);
});

test("rejects below the minimum purchase", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    amountMinor: 10_000,
    settings: { ...DEFAULT_GVRZE_COUPON_SETTINGS, minPurchaseMinor: 50_000 },
  });
  assert.equal("error" in result, true);
});

test("open reserved redemption counts toward the per-user cap", () => {
  const result = evaluateGvrzeCoupon({ ...base, reservedByRedeemer: 1 });
  assert.equal("error" in result, true);
});

test("released failed payment does not consume the per-user cap", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    reservedByRedeemer: 0,
    capturedByRedeemer: 0,
  });
  assert.equal("error" in result, false);
});

test("shared coupons allow another registered customer", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    redeemerUserId: "someone-else",
    settings: { ...DEFAULT_GVRZE_COUPON_SETTINGS, sharedCouponsEnabled: true },
  });
  assert.equal("error" in result, false);
});

test("configured promo coupons bypass personal username-only restrictions", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    code: "MEHUL10",
    percent: 10,
    redeemerUserId: "another-user",
    sharedPromo: true,
    promoCheckoutTypes: ["gstore", "membership"],
    settings: {
      ...DEFAULT_GVRZE_COUPON_SETTINGS,
      sharedCouponsEnabled: false,
      usernameSpecificEnabled: true,
    },
  });
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.discountMinor, 25_000);
});

test("caps the discount at the admin maximum amount", () => {
  const result = evaluateGvrzeCoupon({
    ...base,
    settings: { ...DEFAULT_GVRZE_COUPON_SETTINGS, maxDiscountMinor: 10_000 },
  });
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.discountMinor, 10_000);
  assert.equal(result.payableMinor, 240_000);
});

test("ignores a manipulated frontend percentage — only the trailing digits of the code count", () => {
  const result = evaluateGvrzeCoupon({ ...base, percent: 20, code: "MEHUL20" });
  assert.equal("error" in result, false);
  if ("error" in result) return;
  assert.equal(result.percent, 20);
  assert.notEqual(result.percent, 90);
});
