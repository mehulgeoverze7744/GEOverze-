import assert from "node:assert/strict";
import test from "node:test";

import {
  logGstoreShipmentScheduleResult,
  shouldRunPostPaymentGstoreEffects,
} from "./gstorePaymentShipmentSchedule.server.ts";

test("shouldRunPostPaymentGstoreEffects only on successful paid Gstore checkout", () => {
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "success", gstoreOrderId: "ord-1" }),
    true,
  );
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "failed", gstoreOrderId: "ord-1" }),
    false,
  );
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "success", gstoreOrderId: null }),
    false,
  );
  assert.equal(
    shouldRunPostPaymentGstoreEffects({ paymentOutcome: "success", gstoreOrderId: "  " }),
    false,
  );
});

test("logGstoreShipmentScheduleResult accepts failure without throwing", () => {
  logGstoreShipmentScheduleResult("ord", { outcome: "error", message: "timeout" });
  logGstoreShipmentScheduleResult("ord", {
    outcome: "ineligible",
    code: "active_shipment_exists",
  });
});