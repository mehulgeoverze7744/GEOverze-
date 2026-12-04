import assert from "node:assert/strict";
import test from "node:test";

import {
  clearPendingRazorpaySubscriptionVerify,
  readPendingRazorpaySubscriptionVerify,
  savePendingRazorpaySubscriptionVerify,
} from "./razorpayCheckoutVerifySession.ts";

test("razorpayCheckoutVerifySession round-trips in browser-like storage", () => {
  const store = new Map<string, string>();
  const g = globalThis as {
    sessionStorage?: Storage;
  };
  const prior = g.sessionStorage;
  g.sessionStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };

  const subId = "aee74265-9b9b-4256-8fe3-ccd7dd9bbb0c";
  savePendingRazorpaySubscriptionVerify(subId, {
    checkout: {
      paymentId: "pay_Test01",
      signature: "sig_test",
      orderId: "",
      subscriptionId: "sub_Test01",
    },
    rzp_subscription_id: "sub_Test01",
  });

  const pending = readPendingRazorpaySubscriptionVerify(subId);
  assert.equal(pending?.rzp_payment_id, "pay_Test01");
  assert.equal(pending?.rzp_signature, "sig_test");

  clearPendingRazorpaySubscriptionVerify(subId);
  assert.equal(readPendingRazorpaySubscriptionVerify(subId), null);

  g.sessionStorage = prior;
});