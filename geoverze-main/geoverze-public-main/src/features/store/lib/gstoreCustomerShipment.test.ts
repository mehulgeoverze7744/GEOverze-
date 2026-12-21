import assert from "node:assert/strict";
import test from "node:test";

import {
  isCarrierBookedCustomerShipment,
  isInternalPendingCustomerShipment,
  mapCustomerShipmentEvents,
} from "./gstoreCustomerShipment.ts";

test("internal pending is not treated as carrier booked", () => {
  const shipment = {
    awb: null,
    courier_name: null,
    tracking_url: null,
    shipment_status: "pending",
  };
  assert.equal(isInternalPendingCustomerShipment(shipment), true);
  assert.equal(isCarrierBookedCustomerShipment(shipment), false);
});

test("in transit with AWB is carrier booked", () => {
  const shipment = {
    awb: "AWB1",
    courier_name: "Delhivery",
    tracking_url: null,
    shipment_status: "in_transit",
  };
  assert.equal(isInternalPendingCustomerShipment(shipment), false);
  assert.equal(isCarrierBookedCustomerShipment(shipment), true);
});

test("mapCustomerShipmentEvents omits raw payload fields", () => {
  const rows = mapCustomerShipmentEvents([
    {
      id: "e1",
      status: "in_transit",
      event_description: "Reached hub",
      event_timestamp: "2026-01-01T10:00:00Z",
    },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.description, "Reached hub");
});