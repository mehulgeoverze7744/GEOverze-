import assert from "node:assert/strict";
import test from "node:test";

import {
  defaultCheckoutGateway,
  listSelectableGateways,
  offerAlternateGateway,
  resolveCustomerGatewayChoice,
  gatewayFailureMessage,
} from "./gatewaySelection.ts";
import type { GatewayAvailability } from "./gatewaySelection.ts";

const both: GatewayAvailability[] = [
  { id: "cashfree", name: "Cashfree", enabled: true, configured: true, role: "primary" },
  { id: "razorpay", name: "Razorpay", enabled: true, configured: true, role: "secondary" },
];

test("Cashfree is the default whenever it is enabled and configured", () => {
  assert.equal(defaultCheckoutGateway(both), "cashfree");
});

test("customers can switch to Razorpay before paying", () => {
  const resolved = resolveCustomerGatewayChoice({ requested: "razorpay", gateways: both });
  assert.equal(resolved.provider, "razorpay");
  assert.equal(resolved.reason, "customer_selected");
});

test("disabled or unconfigured gateways are hidden", () => {
  const selectable = listSelectableGateways([
    { id: "cashfree", name: "Cashfree", enabled: false, configured: true, role: "primary" },
    { id: "razorpay", name: "Razorpay", enabled: true, configured: false, role: "secondary" },
  ]);
  assert.equal(selectable.length, 0);
});

test("Cashfree failure offers Razorpay as a new transaction", () => {
  const decision = offerAlternateGateway({
    failedProvider: "cashfree",
    paymentStatus: "failed",
    gateways: both,
  });
  assert.equal(decision.allowed, true);
  if (decision.allowed) assert.equal(decision.alternate, "razorpay");
});

test("pending Cashfree sessions must not spawn Razorpay", () => {
  const decision = offerAlternateGateway({
    failedProvider: "cashfree",
    paymentStatus: "pending",
    gateways: both,
  });
  assert.equal(decision.allowed, false);
  if (!decision.allowed) assert.equal(decision.reason, "pending_same_session");
});

test("gateway failure messages are customer-readable", () => {
  assert.match(gatewayFailureMessage("cashfree", "session expired"), /Cashfree/);
});
