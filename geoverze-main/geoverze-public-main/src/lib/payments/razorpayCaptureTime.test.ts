import assert from "node:assert/strict";
import test from "node:test";

import { razorpayPaymentCaptureAnchorIso } from "./razorpayCaptureTime.ts";

test("razorpayPaymentCaptureAnchorIso converts Unix seconds", () => {
  const iso = razorpayPaymentCaptureAnchorIso({
    id: "pay_test",
    amount: 39500,
    currency: "INR",
    status: "captured",
    captured: true,
    created_at: 1_766_144_974,
  });
  assert.equal(iso, new Date(1_766_144_974 * 1000).toISOString());
});

test("razorpayPaymentCaptureAnchorIso returns null when missing", () => {
  assert.equal(
    razorpayPaymentCaptureAnchorIso({
      id: "pay_test",
      amount: 1,
      currency: "INR",
      status: "captured",
      captured: true,
    }),
    null,
  );
});