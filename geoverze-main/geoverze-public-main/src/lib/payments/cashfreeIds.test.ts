import assert from "node:assert/strict";
import test from "node:test";

import {
  cashfreeOrderId,
  cashfreeRefundId,
  cashfreeRupeesToPaise,
  cashfreeSubscriptionId,
  isInternalUuid,
  paiseToCashfreeRupees,
  splitInternalAndProviderIds,
} from "./cashfreeIds.ts";

test("internal UUIDs stay separate from Cashfree merchant ids", () => {
  const uuid = "550e8400-e29b-41d4-a716-446655440000";
  assert.equal(isInternalUuid(uuid), true);
  assert.equal(isInternalUuid("gvrzo550e8400e29b41d4a7164466554400"), false);
  assert.equal(isInternalUuid("sub_ABC123"), false);
  assert.match(cashfreeOrderId(uuid), /^gvrzo/);
  assert.match(cashfreeSubscriptionId(uuid), /^gvrzs/);
  assert.match(cashfreeRefundId(uuid), /^gvrzr/);
  assert.ok(cashfreeOrderId(uuid).length <= 45);
});

test("provider ids such as sub_* are not treated as internal UUIDs", () => {
  const split = splitInternalAndProviderIds("sub_N3xampleRazorpay");
  assert.equal(split.internalUuid, null);
  assert.equal(split.providerId, "sub_N3xampleRazorpay");
  const internal = splitInternalAndProviderIds("550e8400-e29b-41d4-a716-446655440000");
  assert.equal(internal.internalUuid, "550e8400-e29b-41d4-a716-446655440000");
  assert.equal(internal.providerId, null);
});

test("Cashfree amounts are rupees, stored internally as paise", () => {
  assert.equal(paiseToCashfreeRupees(9900), 99);
  assert.equal(cashfreeRupeesToPaise(99), 9900);
  assert.equal(cashfreeRupeesToPaise(399.5), 39950);
});
