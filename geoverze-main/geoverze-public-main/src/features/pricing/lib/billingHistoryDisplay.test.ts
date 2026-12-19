import assert from "node:assert/strict";
import test from "node:test";

import {
  formatBillingPaymentReference,
  formatBillingStatusLabel,
} from "./billingHistoryDisplay.ts";

test("formatBillingPaymentReference hides rzp_pending placeholders", () => {
  assert.equal(
    formatBillingPaymentReference("rzp_pending_aee74265-9b9b-4256-8fe3-ccd7dd9bbb0c", null),
    "Awaiting payment confirmation",
  );
  assert.equal(formatBillingPaymentReference("pay_LiveMasked", null), "pay_LiveMasked");
  assert.equal(formatBillingPaymentReference(null, "inv_123"), "inv_123");
});

test("cancelled payment with internal placeholder does not show awaiting confirmation", () => {
  assert.equal(
    formatBillingPaymentReference("rzp_pending_test-id", null, "cancelled"),
    "Checkout cancelled — no charge",
  );
  assert.equal(
    formatBillingPaymentReference("rzp_pending_test-id", null, "failed"),
    "Payment not completed",
  );
});

test("formatBillingStatusLabel uses canonical uppercase labels", () => {
  assert.equal(formatBillingStatusLabel("paid"), "PAID");
  assert.equal(formatBillingStatusLabel("pending"), "PENDING");
  assert.equal(formatBillingStatusLabel("failed"), "FAILED");
});