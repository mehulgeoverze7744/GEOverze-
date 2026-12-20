import assert from "node:assert/strict";
import test from "node:test";

import {
  ORBIT_CANONICAL_FULFILLMENT_SLUG,
  ORBIT_LEGACY_ORDER_SLUG,
  indexFulfillmentRowsForOrderLines,
} from "./gstoreFulfillmentSlug.ts";
import {
  evaluateShipmentEligibility,
  isValidIndiaPhone,
  isValidIndiaPincode,
  orderRequiresPhysicalFulfillment,
} from "./shipmentEligibility.ts";

const physicalMap = new Map<string, boolean>([["tee-slug", true]]);

const paidOrder = {
  payment_status: "paid",
  order_status: "confirmed",
  customer_phone: "9876543210",
  shipping_pincode: "110001",
  shipping_line1: "12 Example St",
  shipping_city: "Delhi",
  shipping_state: "DL",
  shipping_country: "India",
};

test("unpaid order cannot create a shipment", () => {
  const result = evaluateShipmentEligibility({
    order: { ...paidOrder, payment_status: "pending" },
    lines: [{ product_slug: "tee-slug", quantity: 1 }],
    physicalBySlug: physicalMap,
    fulfillmentBySlug: new Map([
      [
        "tee-slug",
        {
          product_slug: "tee-slug",
          requires_shipping: true,
          logistics_ready: true,
          weight_g: 200,
          length_cm: 20,
          breadth_cm: 15,
          height_cm: 3,
        },
      ],
    ]),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "unpaid");
});

test("missing product dimensions block shipment", () => {
  const result = evaluateShipmentEligibility({
    order: paidOrder,
    lines: [{ product_slug: "tee-slug", quantity: 1 }],
    physicalBySlug: physicalMap,
    fulfillmentBySlug: new Map([
      [
        "tee-slug",
        {
          product_slug: "tee-slug",
          requires_shipping: true,
          logistics_ready: false,
          weight_g: null,
          length_cm: null,
          breadth_cm: null,
          height_cm: null,
        },
      ],
    ]),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "logistics_incomplete");
});

test("duplicate shipment blocked when active shipment exists", () => {
  const result = evaluateShipmentEligibility({
    order: paidOrder,
    lines: [{ product_slug: "tee-slug", quantity: 1 }],
    physicalBySlug: physicalMap,
    fulfillmentBySlug: new Map([
      [
        "tee-slug",
        {
          product_slug: "tee-slug",
          requires_shipping: true,
          logistics_ready: true,
          weight_g: 200,
          length_cm: 20,
          breadth_cm: 15,
          height_cm: 3,
        },
      ],
    ]),
    hasActiveShipment: true,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "active_shipment_exists");
});

test("pincode validation accepts six-digit India pincodes", () => {
  assert.equal(isValidIndiaPincode("110001"), true);
  assert.equal(isValidIndiaPincode("11000"), false);
});

test("missing or invalid phone blocks shipment", () => {
  assert.equal(isValidIndiaPhone("9876543210"), true);
  const result = evaluateShipmentEligibility({
    order: { ...paidOrder, customer_phone: "" },
    lines: [{ product_slug: "tee-slug", quantity: 1 }],
    physicalBySlug: physicalMap,
    fulfillmentBySlug: new Map([
      [
        "tee-slug",
        {
          product_slug: "tee-slug",
          requires_shipping: true,
          logistics_ready: true,
          weight_g: 200,
          length_cm: 20,
          breadth_cm: 15,
          height_cm: 3,
        },
      ],
    ]),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "missing_phone");
});

test("non-India shipping country blocks shipment creation", () => {
  const result = evaluateShipmentEligibility({
    order: { ...paidOrder, shipping_country: "United States" },
    lines: [{ product_slug: "tee-slug", quantity: 1 }],
    physicalBySlug: physicalMap,
    fulfillmentBySlug: new Map([
      [
        "tee-slug",
        {
          product_slug: "tee-slug",
          requires_shipping: true,
          logistics_ready: true,
          weight_g: 200,
          length_cm: 20,
          breadth_cm: 15,
          height_cm: 3,
        },
      ],
    ]),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "unsupported_country");
});

test("historical ORBIT order line resolves canonical fulfillment measurements", () => {
  const fulfillmentBySlug = indexFulfillmentRowsForOrderLines(
    [
      {
        product_slug: ORBIT_CANONICAL_FULFILLMENT_SLUG,
        requires_shipping: true,
        logistics_ready: true,
        weight_g: 350,
        length_cm: 35,
        breadth_cm: 25,
        height_cm: 2,
      },
    ],
    [ORBIT_LEGACY_ORDER_SLUG],
  );
  const result = evaluateShipmentEligibility({
    order: paidOrder,
    lines: [{ product_slug: ORBIT_LEGACY_ORDER_SLUG, quantity: 1 }],
    physicalBySlug: new Map([[ORBIT_LEGACY_ORDER_SLUG, true]]),
    fulfillmentBySlug,
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, true);
});

test("current ORBIT storefront slug uses same fulfillment row", () => {
  const fulfillmentBySlug = indexFulfillmentRowsForOrderLines(
    [
      {
        product_slug: ORBIT_CANONICAL_FULFILLMENT_SLUG,
        requires_shipping: true,
        logistics_ready: true,
        weight_g: 350,
        length_cm: 35,
        breadth_cm: 25,
        height_cm: 2,
      },
    ],
    [ORBIT_CANONICAL_FULFILLMENT_SLUG],
  );
  const result = evaluateShipmentEligibility({
    order: paidOrder,
    lines: [{ product_slug: ORBIT_CANONICAL_FULFILLMENT_SLUG, quantity: 1 }],
    physicalBySlug: new Map([[ORBIT_CANONICAL_FULFILLMENT_SLUG, true]]),
    fulfillmentBySlug,
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, true);
});

test("mixed physical and digital lines only require physical fulfillment", () => {
  const result = evaluateShipmentEligibility({
    order: paidOrder,
    lines: [
      { product_slug: "digital-badge", quantity: 1 },
      { product_slug: "tee-slug", quantity: 2 },
    ],
    physicalBySlug: new Map([
      ["digital-badge", false],
      ["tee-slug", true],
    ]),
    fulfillmentBySlug: new Map([
      [
        "tee-slug",
        {
          product_slug: "tee-slug",
          requires_shipping: true,
          logistics_ready: true,
          weight_g: 200,
          length_cm: 20,
          breadth_cm: 15,
          height_cm: 3,
        },
      ],
    ]),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, true);
});

test("non-physical-only orders are ineligible for shipment", () => {
  const result = evaluateShipmentEligibility({
    order: paidOrder,
    lines: [{ product_slug: "digital-badge", quantity: 1 }],
    physicalBySlug: new Map([["digital-badge", false]]),
    fulfillmentBySlug: new Map(),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "not_physical");
});

test("invalid destination PIN blocks shipment", () => {
  const result = evaluateShipmentEligibility({
    order: { ...paidOrder, shipping_pincode: "ABCDE" },
    lines: [{ product_slug: "tee-slug", quantity: 1 }],
    physicalBySlug: physicalMap,
    fulfillmentBySlug: new Map([
      [
        "tee-slug",
        {
          product_slug: "tee-slug",
          requires_shipping: true,
          logistics_ready: true,
          weight_g: 200,
          length_cm: 20,
          breadth_cm: 15,
          height_cm: 3,
        },
      ],
    ]),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "invalid_pincode");
});

test("unsupported physical SKU without fulfillment row is ineligible", () => {
  const result = evaluateShipmentEligibility({
    order: paidOrder,
    lines: [{ product_slug: "unknown-tee", quantity: 1 }],
    physicalBySlug: new Map([["unknown-tee", true]]),
    fulfillmentBySlug: new Map(),
    hasActiveShipment: false,
  });
  assert.equal(result.eligible, false);
  if (!result.eligible) assert.equal(result.code, "missing_fulfillment_row");
});

test("orderRequiresPhysicalFulfillment respects catalog flags", () => {
  const map = new Map([
    ["digital", false],
    ["tee", true],
  ]);
  assert.equal(
    orderRequiresPhysicalFulfillment([{ product_slug: "digital", quantity: 1 }], map),
    false,
  );
  assert.equal(
    orderRequiresPhysicalFulfillment([{ product_slug: "tee", quantity: 1 }], map),
    true,
  );
});