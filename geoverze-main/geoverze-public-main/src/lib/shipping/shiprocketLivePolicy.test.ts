import assert from "node:assert/strict";
import test from "node:test";

import {
  shiprocketLiveAutomaticForOrder,
  shiprocketLiveWritesForContext,
} from "./shiprocketLivePolicy.server.ts";

const pilot = "550e8400-e29b-41d4-a716-446655440000";

function withEnv(overrides: Record<string, string | undefined>, fn: () => void) {
  const prev: Record<string, string | undefined> = {};
  for (const key of Object.keys(overrides)) {
    prev[key] = process.env[key];
    const value = overrides[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    fn();
  } finally {
    for (const key of Object.keys(prev)) {
      if (prev[key] === undefined) delete process.env[key];
      else process.env[key] = prev[key];
    }
  }
}

test("live writes stay off when SHIPROCKET_LIVE_ENABLED is false", () => {
  withEnv(
    {
      SHIPROCKET_LIVE_ENABLED: "false",
      SHIPROCKET_LIVE_PILOT_ORDER_ID: pilot,
    },
    () => {
      assert.equal(shiprocketLiveAutomaticForOrder(pilot), false);
      assert.equal(shiprocketLiveWritesForContext(pilot, "post_payment"), false);
      assert.equal(shiprocketLiveWritesForContext(pilot, "admin"), false);
    },
  );
});

test("pilot order is the only automatic post-payment target when live is on", () => {
  withEnv(
    {
      SHIPROCKET_LIVE_ENABLED: "true",
      SHIPROCKET_LIVE_PILOT_ORDER_ID: pilot,
      SHIPROCKET_LIVE_AUTOMATE_NEW_ORDERS: "false",
    },
    () => {
      assert.equal(shiprocketLiveAutomaticForOrder(pilot), true);
      assert.equal(shiprocketLiveAutomaticForOrder("other-order"), false);
      assert.equal(shiprocketLiveWritesForContext(pilot, "post_payment"), true);
      assert.equal(shiprocketLiveWritesForContext("other-order", "post_payment"), false);
      assert.equal(shiprocketLiveWritesForContext("other-order", "admin"), true);
    },
  );
});

test("automate flag enables all new orders without a pilot", () => {
  withEnv(
    {
      SHIPROCKET_LIVE_ENABLED: "true",
      SHIPROCKET_LIVE_AUTOMATE_NEW_ORDERS: "true",
      SHIPROCKET_LIVE_PILOT_ORDER_ID: undefined,
    },
    () => {
      assert.equal(shiprocketLiveAutomaticForOrder("any-order-id"), true);
    },
  );
});