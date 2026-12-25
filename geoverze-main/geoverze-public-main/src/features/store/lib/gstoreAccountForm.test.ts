import assert from "node:assert/strict";
import test from "node:test";

import {
  gstoreAccountFormIsValid,
  normalizeGstoreAccountForm,
  validateGstoreAccountForm,
} from "./gstoreAccountForm.ts";

test("requires name and email", () => {
  const errors = validateGstoreAccountForm({ name: "  ", email: "", phone: "" });
  assert.equal(errors.name, "Name is required");
  assert.equal(errors.email, "Email is required");
  assert.equal(errors.phone, undefined);
  assert.equal(gstoreAccountFormIsValid(errors), false);
});

test("rejects an invalid email", () => {
  const errors = validateGstoreAccountForm({
    name: "Sarvadnya Mistry",
    email: "not-an-email",
    phone: "",
  });
  assert.equal(errors.email, "Enter a valid email address");
});

test("accepts a valid name and email with a blank phone", () => {
  const errors = validateGstoreAccountForm({
    name: "Sarvadnya Mistry",
    email: "sarvadnyamistry@gmail.com",
    phone: "",
  });
  assert.deepEqual(errors, {});
  assert.equal(gstoreAccountFormIsValid(errors), true);
});

test("accepts an optional phone number", () => {
  const errors = validateGstoreAccountForm({
    name: "Sarvadnya Mistry",
    email: "sarvadnyamistry@gmail.com",
    phone: "+91 9167515486",
  });
  assert.deepEqual(errors, {});
});

test("rejects an invalid optional phone number", () => {
  const errors = validateGstoreAccountForm({
    name: "Sarvadnya Mistry",
    email: "sarvadnyamistry@gmail.com",
    phone: "12",
  });
  assert.equal(errors.phone, "Enter a valid phone number, or leave this field blank");
});

test("normalizes whitespace", () => {
  assert.deepEqual(
    normalizeGstoreAccountForm({
      name: "  Sarvadnya   Mistry  ",
      email: "  sarvadnyamistry@gmail.com ",
      phone: "  +91 9167515486  ",
    }),
    {
      name: "Sarvadnya Mistry",
      email: "sarvadnyamistry@gmail.com",
      phone: "+91 9167515486",
    },
  );
});
