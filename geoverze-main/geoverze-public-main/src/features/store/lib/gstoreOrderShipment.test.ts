import assert from "node:assert/strict";
import test from "node:test";

import { buildGstoreShippingCustomerView } from "./gstoreOrderShipment.ts";

test("paid order without shipment shows preparing state", () => {
  const view = buildGstoreShippingCustomerView({
    payment_status: "paid",
    order_status: "confirmed",
    tracking_number: null,
    shipment: null,
  });
  assert.equal(view.showTrackButton, false);
  assert.match(view.headline, /Preparing/i);
});

test("GV-10032: paid order with shipment row but no AWB shows preparation in progress", () => {
  const view = buildGstoreShippingCustomerView({
    payment_status: "paid",
    order_status: "confirmed",
    tracking_number: null,
    shipment: {
      awb: null,
      courier_name: null,
      tracking_url: null,
      shipment_status: "pending",
    },
  });
  assert.equal(view.showTrackButton, false);
  assert.equal(view.headline, "Shipment booking pending");
  assert.match(view.detail ?? "", /Courier booking is not complete/i);
});

test("paid order with AWB but no tracking URL does not invent a link", () => {
  const view = buildGstoreShippingCustomerView({
    payment_status: "paid",
    order_status: "confirmed",
    tracking_number: null,
    shipment: {
      awb: "123456789",
      courier_name: "Delhivery",
      tracking_url: null,
      shipment_status: "in_transit",
    },
  });
  assert.equal(view.showTrackButton, false);
  assert.equal(view.trackingUrl, null);
  assert.equal(view.awbLabel, "123456789");
});

test("shipment with valid tracking URL enables Track My Order", () => {
  const view = buildGstoreShippingCustomerView({
    payment_status: "paid",
    order_status: "shipped",
    tracking_number: null,
    shipment: {
      awb: "123456789",
      courier_name: "Delhivery",
      tracking_url: "https://track.carrier.example/awb/123",
      shipment_status: "in_transit",
    },
  });
  assert.equal(view.showTrackButton, true);
  assert.equal(view.trackingUrl, "https://track.carrier.example/awb/123");
});

test("paid shipment with persisted ETD shows 26 December 2026", () => {
  const view = buildGstoreShippingCustomerView({
    payment_status: "paid",
    order_status: "confirmed",
    tracking_number: null,
    shipment: {
      awb: "7D147434823",
      courier_name: "DTDC Surface",
      tracking_url: "https://shiprocket.co/tracking/7D147434823",
      shipment_status: "pickup_scheduled",
      estimated_delivery_date: "2026-12-26",
    },
  });
  assert.equal(view.showEstimatedDelivery, true);
  assert.equal(view.estimatedDeliveryLabel, "26 December 2026");
});

test("AWB without ETD shows awaiting courier estimate", () => {
  const view = buildGstoreShippingCustomerView({
    payment_status: "paid",
    order_status: "confirmed",
    tracking_number: null,
    shipment: {
      awb: "7D147434823",
      courier_name: "DTDC Surface",
      tracking_url: null,
      shipment_status: "pickup_scheduled",
      estimated_delivery_date: null,
    },
  });
  assert.equal(view.showEstimatedDelivery, true);
  assert.equal(view.estimatedDeliveryLabel, "Awaiting courier estimate");
});

test("rejects non-http tracking_url values", () => {
  const view = buildGstoreShippingCustomerView({
    payment_status: "paid",
    order_status: "shipped",
    tracking_number: null,
    shipment: {
      awb: "1",
      courier_name: "X",
      tracking_url: "javascript:alert(1)",
      shipment_status: "in_transit",
    },
  });
  assert.equal(view.showTrackButton, false);
  assert.equal(view.trackingUrl, null);
});