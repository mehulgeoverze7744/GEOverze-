import assert from "node:assert/strict";
import test from "node:test";

import {
  formatGstoreProfilePhone,
  gstoreProfileChanges,
  gstoreProfileFormIsValid,
  normalizeGstoreProfileForm,
  phoneFromAuthUser,
  validateGstoreProfileForm,
} from "./gstoreProfileForm.ts";

test("requires a name", () => {
  const errors = validateGstoreProfileForm({ name: "  ", phone: "", email: "a@b.com" });
  assert.equal(errors.name, "Name is required");
  assert.equal(gstoreProfileFormIsValid(errors), false);
});

test("rejects an invalid email", () => {
  const errors = validateGstoreProfileForm({
    name: "Sarvadnya Mistry",
    phone: "",
    email: "not-an-email",
  });
  assert.equal(errors.email, "Enter a valid email address");
});

test("allows a blank optional phone", () => {
  const errors = validateGstoreProfileForm({
    name: "Sarvadnya Mistry",
    phone: "",
    email: "sarvadnyamistry@gmail.com",
  });
  assert.deepEqual(errors, {});
});

test("accepts Indian +91 mobile numbers", () => {
  for (const phone of ["+91 9167515486", "9167515486", "+919167515486"]) {
    const errors = validateGstoreProfileForm({
      name: "Sarvadnya Mistry",
      phone,
      email: "sarvadnyamistry@gmail.com",
    });
    assert.deepEqual(errors, {}, phone);
  }
});

test("rejects a non-Indian or short phone", () => {
  const errors = validateGstoreProfileForm({
    name: "Sarvadnya Mistry",
    phone: "12",
    email: "sarvadnyamistry@gmail.com",
  });
  assert.equal(
    errors.phone,
    "Enter a valid 10-digit Indian mobile number, or leave this field blank",
  );
});

test("formats Indian numbers with a +91 prefix", () => {
  assert.equal(formatGstoreProfilePhone("9167515486"), "+91 9167515486");
  assert.equal(formatGstoreProfilePhone("+919167515486"), "+91 9167515486");
  assert.equal(formatGstoreProfilePhone(""), "");
});

test("reads phone from auth metadata before the auth phone field", () => {
  assert.equal(
    phoneFromAuthUser({
      phone: "9999999999",
      user_metadata: { phone: "+91 9167515486" },
    }),
    "+91 9167515486",
  );
  assert.equal(phoneFromAuthUser({ phone: "9167515486", user_metadata: {} }), "+91 9167515486");
  assert.equal(phoneFromAuthUser(null), "");
});

test("reports only fields that actually changed", () => {
  const original = {
    name: "Sarvadnya Mistry",
    phone: "+91 9167515486",
    email: "sarvadnyamistry@gmail.com",
  };
  assert.deepEqual(gstoreProfileChanges(original, original), {});
  assert.deepEqual(
    gstoreProfileChanges(original, { ...original, name: "  Sarvadnya  Mistry " }),
    {},
  );
  assert.deepEqual(gstoreProfileChanges(original, { ...original, name: "Ada Lovelace" }), {
    name: "Ada Lovelace",
  });
  assert.deepEqual(gstoreProfileChanges(original, { ...original, phone: "" }), { phone: "" });
  assert.deepEqual(
    gstoreProfileChanges(original, { ...original, email: "Ada@example.com" }),
    { email: "Ada@example.com" },
  );
});

test("normalizes name whitespace", () => {
  assert.equal(
    normalizeGstoreProfileForm({
      name: "  Sarvadnya   Mistry  ",
      phone: "9167515486",
      email: "  a@b.com ",
    }).name,
    "Sarvadnya Mistry",
  );
});
