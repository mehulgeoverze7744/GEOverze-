import assert from "node:assert/strict";
import test from "node:test";

import { shouldAdvanceShipmentStatus } from "./shipmentStatusProgress.ts";

test("delivered is terminal and ignores regressions", () => {
  assert.equal(shouldAdvanceShipmentStatus("delivered", "in_transit"), false);
  assert.equal(shouldAdvanceShipmentStatus("delivered", "out_for_delivery"), false);
});

test("out-of-order in_transit does not regress from out_for_delivery", () => {
  assert.equal(shouldAdvanceShipmentStatus("out_for_delivery", "in_transit"), false);
});

test("normal lifecycle advances forward", () => {
  assert.equal(shouldAdvanceShipmentStatus("pending", "created"), true);
  assert.equal(shouldAdvanceShipmentStatus("created", "picked_up"), true);
  assert.equal(shouldAdvanceShipmentStatus("picked_up", "in_transit"), true);
  assert.equal(shouldAdvanceShipmentStatus("in_transit", "delivered"), true);
});

test("same status does not advance", () => {
  assert.equal(shouldAdvanceShipmentStatus("in_transit", "in_transit"), false);
});

test("exception and cancelled can apply before delivered", () => {
  assert.equal(shouldAdvanceShipmentStatus("in_transit", "exception"), true);
  assert.equal(shouldAdvanceShipmentStatus("in_transit", "cancelled"), true);
});

test("internal pending is not regressed by carrier booked states", () => {
  assert.equal(shouldAdvanceShipmentStatus("pending", "in_transit"), true);
});