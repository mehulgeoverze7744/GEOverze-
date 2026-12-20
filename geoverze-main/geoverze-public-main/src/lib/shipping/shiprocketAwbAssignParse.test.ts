import assert from "node:assert/strict";
import test from "node:test";

import {
  buildGstoreShipmentRowPatchFromAwbAssignment,
  parseShiprocketAssignAwbResponse,
  parseShiprocketCreateAdhocResponse,
} from "./shiprocketAwbAssignParse.server.ts";

const ASSIGN_SUCCESS = {
  awb_assign_status: 1,
  response: {
    data: {
      courier_company_id: 142,
      awb_code: "321055706540",
      cod: 0,
      order_id: 281248157,
      shipment_id: 16090281,
      awb_code_status: 1,
      courier_name: "Amazon Surface",
      pickup_scheduled_date: "2022-11-25 14:00:00",
    },
  },
};

test("parseShiprocketAssignAwbResponse reads official response.data fields", () => {
  const parsed = parseShiprocketAssignAwbResponse(ASSIGN_SUCCESS);
  assert.equal(parsed.outcome, "assigned");
  if (parsed.outcome !== "assigned") return;
  assert.equal(parsed.assignment.awbCode, "321055706540");
  assert.equal(parsed.assignment.courierCompanyId, "142");
  assert.equal(parsed.assignment.courierName, "Amazon Surface");
  assert.equal(parsed.assignment.shiprocketShipmentId, "16090281");

  const patch = buildGstoreShipmentRowPatchFromAwbAssignment(parsed.assignment, ASSIGN_SUCCESS);
  assert.equal(patch.shipment_status, "awb_assigned");
  assert.equal(patch.awb, "321055706540");
  assert.equal(patch.courier_id, "142");
  assert.equal(patch.courier_name, "Amazon Surface");
});

test("parseShiprocketAssignAwbResponse fails on awb_assign_status 0 with awb_assign_error", () => {
  const parsed = parseShiprocketAssignAwbResponse({
    awb_assign_status: 0,
    response: { data: { awb_assign_error: "Awb Assignment Failed" } },
  });
  assert.equal(parsed.outcome, "failed");
  if (parsed.outcome === "failed") {
    assert.equal(parsed.message, "Awb Assignment Failed");
  }
});

test("parseShiprocketAssignAwbResponse fails when success flag lacks awb_code", () => {
  const parsed = parseShiprocketAssignAwbResponse({
    awb_assign_status: 1,
    response: { data: { courier_company_id: 1 } },
  });
  assert.equal(parsed.outcome, "failed");
});

test("parseShiprocketAssignAwbResponse treats hyperlocal processing separately", () => {
  const parsed = parseShiprocketAssignAwbResponse({
    success: true,
    message: "We are processing your request",
  });
  assert.equal(parsed.outcome, "processing");
});

test("parseShiprocketCreateAdhocResponse requires Shiprocket order and shipment ids", () => {
  const ok = parseShiprocketCreateAdhocResponse({
    order_id: 384493201,
    shipment_id: 372910442,
    status: "NEW",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.ids.shiprocketOrderId, "384493201");
    assert.equal(ok.ids.shiprocketShipmentId, "372910442");
  }
  const bad = parseShiprocketCreateAdhocResponse({ status: "NEW" });
  assert.equal(bad.ok, false);
});