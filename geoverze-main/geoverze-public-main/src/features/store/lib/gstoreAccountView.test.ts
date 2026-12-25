import assert from "node:assert/strict";
import test from "node:test";

import { gstoreAccountView } from "./gstoreAccountView.ts";

test("waits while the session is unknown", () => {
  assert.equal(gstoreAccountView("unknown"), "loading");
});

test("shows the guest page when signed out", () => {
  assert.equal(gstoreAccountView("signed-out"), "guest");
});

test("shows My Account when signed in", () => {
  assert.equal(gstoreAccountView("signed-in"), "account");
});
