import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_PHONE_COUNTRY,
  formatInternationalPhone,
  isValidNationalPhone,
  nationalPhoneDigits,
  parseStoredPhone,
} from "./phoneCountry.ts";

test("defaults to India +91", () => {
  assert.equal(DEFAULT_PHONE_COUNTRY.iso, "IN");
  assert.equal(DEFAULT_PHONE_COUNTRY.dial, "91");
});

test("keeps only 10 national digits", () => {
  assert.equal(nationalPhoneDigits("91675abc15486"), "9167515486");
  assert.equal(nationalPhoneDigits("9167515486999"), "9167515486");
  assert.equal(isValidNationalPhone("9167515486"), true);
  assert.equal(isValidNationalPhone("91675"), false);
});

test("parses a stored +91 number without counting the calling code", () => {
  const parsed = parseStoredPhone("+91 9167515486");
  assert.equal(parsed.iso, "IN");
  assert.equal(parsed.dial, "91");
  assert.equal(parsed.national, "9167515486");
  assert.equal(formatInternationalPhone(parsed.iso, parsed.national), "+91 9167515486");
});

test("treats a bare 10-digit number as India", () => {
  const parsed = parseStoredPhone("9167515486");
  assert.equal(parsed.iso, "IN");
  assert.equal(parsed.national, "9167515486");
});