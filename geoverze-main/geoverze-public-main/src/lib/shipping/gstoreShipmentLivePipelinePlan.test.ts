import assert from "node:assert/strict";
import test from "node:test";

import {
  existingShipmentBlocksEligibility,
  planLivePipelineSteps,
  shipmentRowNeedsAwbAssignment,
  shipmentRowNeedsCarrierOrderCreate,
} from "./gstoreShipmentLivePipelinePlan.ts";

test("pending row resumes create_order without blocking eligibility", () => {
  const snap = {
    shipment_status: "pending",
    provider_shipment_id: null,
    provider_order_id: null,
    awb: null,
  };
  assert.equal(existingShipmentBlocksEligibility(snap), false);
  assert.equal(shipmentRowNeedsCarrierOrderCreate(snap), true);
  assert.deepEqual(planLivePipelineSteps(snap), ["create_order"]);
});

test("created row resumes AWB assignment after partial success", () => {
  const snap = {
    shipment_status: "created",
    provider_shipment_id: "991122",
    provider_order_id: "8811",
    awb: null,
  };
  assert.equal(existingShipmentBlocksEligibility(snap), false);
  assert.equal(shipmentRowNeedsAwbAssignment(snap), true);
  assert.deepEqual(planLivePipelineSteps(snap), [
    "serviceability",
    "assign_awb",
    "generate_label",
  ]);
});

test("delivered row blocks duplicate eligibility passes", () => {
  const snap = {
    shipment_status: "delivered",
    provider_shipment_id: "1",
    provider_order_id: "2",
    awb: "AWB123",
  };
  assert.equal(existingShipmentBlocksEligibility(snap), false);
  assert.deepEqual(planLivePipelineSteps(snap), []);
});

test("pipeline places label and pickup only after AWB exists", () => {
  const beforeAwb = {
    shipment_status: "created",
    provider_shipment_id: "9911",
    provider_order_id: "8811",
    awb: null,
  };
  assert.deepEqual(planLivePipelineSteps(beforeAwb), [
    "serviceability",
    "assign_awb",
    "generate_label",
  ]);

  const afterAwb = {
    shipment_status: "awb_assigned",
    provider_shipment_id: "9911",
    provider_order_id: "8811",
    awb: "321055706540",
  };
  assert.deepEqual(planLivePipelineSteps(afterAwb), ["schedule_pickup"]);
});

test("in_transit shipment blocks new eligibility", () => {
  const snap = {
    shipment_status: "in_transit",
    provider_shipment_id: "1",
    provider_order_id: "2",
    awb: "AWB123",
  };
  assert.equal(existingShipmentBlocksEligibility(snap), true);
});