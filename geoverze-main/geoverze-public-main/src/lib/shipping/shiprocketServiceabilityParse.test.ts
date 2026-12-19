import assert from "node:assert/strict";
import test from "node:test";

import {
  parseShiprocketServiceabilityResponse,
  verifyConfiguredPickupPincode,
} from "./shiprocketServiceabilityParse.ts";

test("parseShiprocketServiceabilityResponse maps couriers and charges", () => {
  const parsed = parseShiprocketServiceabilityResponse(
    {
      status: 200,
      data: {
        available_courier_companies: [
          {
            courier_company_id: 43,
            courier_name: "Delhivery Surface",
            freight_charge: 54,
            rate: 54,
            estimated_delivery_days: "4",
            etd: "Nov 22, 2026",
          },
        ],
        recommended_courier_company_id: 43,
      },
    },
    200,
  );

  assert.equal(parsed.serviceable, true);
  assert.equal(parsed.courierCount, 1);
  assert.equal(parsed.couriers[0]?.courierName, "Delhivery Surface");
  assert.equal(parsed.couriers[0]?.freightCharge, 54);
  assert.equal(parsed.couriers[0]?.estimatedDeliveryDays, "4");
  assert.equal(parsed.recommendedCourierCompanyId, 43);
});

test("parseShiprocketServiceabilityResponse handles empty courier list", () => {
  const parsed = parseShiprocketServiceabilityResponse(
    { status: 200, data: { available_courier_companies: [] } },
    200,
  );
  assert.equal(parsed.serviceable, false);
  assert.equal(parsed.courierCount, 0);
  assert.deepEqual(parsed.couriers, []);
});

test("parseShiprocketServiceabilityResponse handles missing data without inventing couriers", () => {
  const parsed = parseShiprocketServiceabilityResponse({ status: 404, message: "Not serviceable" }, 404);
  assert.equal(parsed.serviceable, false);
  assert.equal(parsed.apiMessage, "Not serviceable");
  assert.equal(parsed.courierCount, 0);
});

test("verifyConfiguredPickupPincode compares env pickup pin", () => {
  const match = verifyConfiguredPickupPincode({
    configuredPickupPincode: "400705",
    expectedPickupPincode: "400705",
  });
  assert.equal(match.matchesExpected, true);

  const mismatch = verifyConfiguredPickupPincode({
    configuredPickupPincode: "110001",
    expectedPickupPincode: "400705",
  });
  assert.equal(mismatch.matchesExpected, false);
});