import assert from "node:assert/strict";
import test from "node:test";

import {
  EMPTY_GSTORE_ADDRESS,
  formatGstoreAddressSummary,
  gstoreAddressChanged,
  gstoreAddressIsBlank,
  gstoreAddressIsValid,
  normalizeGstoreAddress,
  validateGstoreAddress,
} from "./gstoreAddressForm.ts";

test("requires recipient, phone, house/flat, street, city and PIN", () => {
  const errors = validateGstoreAddress(EMPTY_GSTORE_ADDRESS);
  assert.equal(errors.recipientName, "Full name is required");
  assert.equal(errors.phone, "Phone number is required");
  assert.equal(errors.line1, "House/Flat number is required");
  assert.equal(errors.line2, "Street/Area is required");
  assert.equal(errors.city, "City is required");
  assert.equal(errors.pincode, "Enter a valid 6-digit Indian PIN code");
  assert.equal(gstoreAddressIsValid(errors), false);
});

test("accepts a complete Indian address", () => {
  const errors = validateGstoreAddress({
    recipientName: "Ada Lovelace",
    phone: "+91 9167515486",
    line1: "Flat 12",
    line2: "MG Road",
    landmark: "Near Metro",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    country: "India",
    addressType: "home",
  });
  assert.deepEqual(errors, {});
});

test("rejects a non-Indian PIN and short phone", () => {
  const errors = validateGstoreAddress({
    recipientName: "Ada",
    phone: "12",
    line1: "Flat 1",
    line2: "Street",
    landmark: "",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "012345",
    country: "India",
    addressType: "home",
  });
  assert.equal(errors.phone, "Enter a valid 10-digit Indian mobile number");
  assert.equal(errors.pincode, "Enter a valid 6-digit Indian PIN code");
});

test("landmark is optional", () => {
  const errors = validateGstoreAddress({
    recipientName: "Ada",
    phone: "9167515486",
    line1: "Flat 1",
    line2: "Street",
    landmark: "",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    country: "India",
    addressType: "work",
  });
  assert.deepEqual(errors, {});
});

test("formats a one-line summary without hardcoding the Figma sample", () => {
  assert.equal(
    formatGstoreAddressSummary({
      recipientName: "Ada",
      phone: "9167515486",
      line1: "Flat 12",
      line2: "MG Road",
      landmark: "",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400001",
      country: "India",
      addressType: "home",
    }),
    "Flat 12, MG Road, Mumbai, Maharashtra, 400001, India",
  );
});

test("detects blank and changed addresses", () => {
  assert.equal(gstoreAddressIsBlank(EMPTY_GSTORE_ADDRESS), true);
  const saved = normalizeGstoreAddress({
    recipientName: "Ada",
    phone: "9167515486",
    line1: "Flat 1",
    line2: "Street",
    landmark: "",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    country: "India",
    addressType: "home",
  });
  assert.equal(gstoreAddressChanged(saved, saved), false);
  assert.equal(gstoreAddressChanged(saved, { ...saved, city: "Pune" }), true);
});