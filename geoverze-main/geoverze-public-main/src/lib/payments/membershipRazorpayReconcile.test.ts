import assert from "node:assert/strict";
import test from "node:test";

import { resolveReconcileEventType } from "./membershipRazorpayReconcileLogic.ts";

test("resolveReconcileEventType requires capture before activation mapping", () => {
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "authenticated",
      payment: { status: "authorized", captured: false } as never,
    }),
    null,
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "active",
      payment: { status: "captured", captured: true } as never,
    }),
    "subscription.activated",
  );
  assert.equal(
    resolveReconcileEventType({
      razorpaySubscriptionStatus: "pending",
      payment: { status: "captured", captured: true } as never,
    }),
    "subscription.charged",
  );
});