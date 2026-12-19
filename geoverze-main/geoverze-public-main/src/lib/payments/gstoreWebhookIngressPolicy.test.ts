import assert from "node:assert/strict";
import test from "node:test";

import {
  cashfreeNodeHandlerSchedulesGstoreShipment,
  classifyForwardTransportFailure,
  edgeRazorpayHandlerSchedulesGstoreShipment,
  mustAvoidDualRazorpayProcessing,
  nodeRazorpayHandlerSchedulesGstoreShipment,
  razorpayEdgeWebhookUrl,
  recommendsDirectHostingerRazorpayIngress,
  verifyInternalGstoreWebhookForwardSecret,
} from "./gstoreWebhookIngressPolicy.ts";

test("documented production Razorpay Edge URL shape", () => {
  assert.equal(
    razorpayEdgeWebhookUrl("hcxifkgzugxqijttmpzc"),
    "https://hcxifkgzugxqijttmpzc.supabase.co/functions/v1/razorpay-webhook",
  );
});

test("Node Razorpay ingress schedules shipments; Edge ingress does not (local repo behaviour)", () => {
  assert.equal(nodeRazorpayHandlerSchedulesGstoreShipment(), true);
  assert.equal(edgeRazorpayHandlerSchedulesGstoreShipment(), false);
  assert.equal(cashfreeNodeHandlerSchedulesGstoreShipment(), true);
});

test("Option A recommended for single Hostinger dashboard target", () => {
  assert.equal(recommendsDirectHostingerRazorpayIngress("hostinger_node"), true);
  assert.equal(recommendsDirectHostingerRazorpayIngress("supabase_edge"), false);
});

test("dual Razorpay registration must be avoided", () => {
  assert.equal(mustAvoidDualRazorpayProcessing("dual_registered"), true);
  assert.equal(mustAvoidDualRazorpayProcessing("hostinger_node"), false);
});

test("internal forward auth rejects missing and invalid secrets", () => {
  assert.deepEqual(
    verifyInternalGstoreWebhookForwardSecret({ configuredSecret: "s3", headerSecret: null }),
    { ok: false, code: "missing_header" },
  );
  assert.deepEqual(
    verifyInternalGstoreWebhookForwardSecret({ configuredSecret: null, headerSecret: "s3" }),
    { ok: false, code: "missing_config" },
  );
  assert.deepEqual(
    verifyInternalGstoreWebhookForwardSecret({ configuredSecret: "s3", headerSecret: "wrong" }),
    { ok: false, code: "invalid_secret" },
  );
  assert.deepEqual(
    verifyInternalGstoreWebhookForwardSecret({ configuredSecret: "s3", headerSecret: "s3" }),
    { ok: true },
  );
});

test("forward transport failure classification for retry design", () => {
  assert.equal(classifyForwardTransportFailure({ httpStatus: null, timedOut: true }), "retry");
  assert.equal(classifyForwardTransportFailure({ httpStatus: 503, timedOut: false }), "retry");
  assert.equal(classifyForwardTransportFailure({ httpStatus: 401, timedOut: false }), "no_retry");
  assert.equal(classifyForwardTransportFailure({ httpStatus: 400, timedOut: false }), "no_retry");
});