import assert from "node:assert/strict";
import test from "node:test";

import { gstoreProfileReauthKind } from "./gstoreProfileReauth.ts";

test("password identities use password reauthentication", () => {
  assert.equal(
    gstoreProfileReauthKind({ identities: [{ provider: "email" }] }),
    "password",
  );
});

test("Google-only accounts use Google reauthentication", () => {
  assert.equal(
    gstoreProfileReauthKind({ identities: [{ provider: "google" }] }),
    "google",
  );
});

test("linked email+Google accounts still use password confirmation", () => {
  assert.equal(
    gstoreProfileReauthKind({
      identities: [{ provider: "google" }, { provider: "email" }],
    }),
    "password",
  );
});