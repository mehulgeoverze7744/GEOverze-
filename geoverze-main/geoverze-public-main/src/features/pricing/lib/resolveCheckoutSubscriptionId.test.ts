import assert from "node:assert/strict";
import test from "node:test";

import { isGvrzeSubscriptionUuid } from "./resolveCheckoutSubscriptionId.ts";

test("isGvrzeSubscriptionUuid validates canonical UUIDs", () => {
  assert.equal(isGvrzeSubscriptionUuid("aee74265-9b9b-4256-8fe3-ccd7dd9bbb0c"), true);
  assert.equal(isGvrzeSubscriptionUuid("sub_FakeSub01"), false);
  assert.equal(isGvrzeSubscriptionUuid("pay_FakePay01"), false);
});