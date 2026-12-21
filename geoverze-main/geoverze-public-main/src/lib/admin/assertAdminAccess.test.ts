import assert from "node:assert/strict";
import test from "node:test";

import {
  isAllowlistedAdminEmail,
  isVerifiedEmailIdentity,
  parseAdminEmailAllowlist,
  resolveAdminAccess,
} from "./assertAdminAccess.ts";

const verifiedAdmin = {
  id: "e3e1b889-c473-4544-8113-1bcc8c1d0e42",
  email: "gthegvrze@gmail.com",
  email_confirmed_at: "2026-12-21T00:00:00Z",
};

test("parseAdminEmailAllowlist splits and lowercases emails", () => {
  assert.deepEqual(parseAdminEmailAllowlist("  Alpha@X.com, beta@x.com "), [
    "alpha@x.com",
    "beta@x.com",
  ]);
  assert.deepEqual(parseAdminEmailAllowlist(""), []);
});

test("unverified or missing identities cannot receive admin access", () => {
  assert.equal(isVerifiedEmailIdentity(null), false);
  assert.equal(isVerifiedEmailIdentity({ id: "1", email: "a@b.com" }), false);
  assert.equal(
    isVerifiedEmailIdentity({ id: "1", email: "a@b.com", email_confirmed_at: null }),
    false,
  );
  assert.equal(isVerifiedEmailIdentity(verifiedAdmin), true);
});

test("empty allowlist does not grant every authenticated user", () => {
  const denied = resolveAdminAccess({
    user: verifiedAdmin,
    hasAdminRole: false,
    allowlist: [],
  });
  assert.equal(denied.ok, false);
  if (!denied.ok) {
    assert.equal(denied.status, 403);
    assert.equal(denied.message, "Admin access required.");
  }
});

test("verified identity with is_admin role is granted", () => {
  const granted = resolveAdminAccess({
    user: verifiedAdmin,
    hasAdminRole: true,
    allowlist: [],
  });
  assert.deepEqual(granted, {
    ok: true,
    userId: verifiedAdmin.id,
    email: "gthegvrze@gmail.com",
  });
});

test("GSTORE_ADMIN_EMAILS allowlist still works for verified identities", () => {
  assert.equal(
    isAllowlistedAdminEmail("GtheGvrze@gmail.com", ["gthegvrze@gmail.com"]),
    true,
  );
  const granted = resolveAdminAccess({
    user: verifiedAdmin,
    hasAdminRole: false,
    allowlist: ["gthegvrze@gmail.com"],
  });
  assert.equal(granted.ok, true);
});

test("allowlisted but unverified email is rejected", () => {
  const denied = resolveAdminAccess({
    user: { id: verifiedAdmin.id, email: verifiedAdmin.email, email_confirmed_at: null },
    hasAdminRole: true,
    allowlist: ["gthegvrze@gmail.com"],
  });
  assert.equal(denied.ok, false);
  if (!denied.ok) {
    assert.equal(denied.status, 403);
    assert.equal(denied.message, "Verified email identity required.");
  }
});

test("missing session is unauthenticated, not an admin grant", () => {
  const denied = resolveAdminAccess({
    user: null,
    hasAdminRole: true,
    allowlist: ["gthegvrze@gmail.com"],
  });
  assert.equal(denied.ok, false);
  if (!denied.ok) {
    assert.equal(denied.status, 401);
  }
});
