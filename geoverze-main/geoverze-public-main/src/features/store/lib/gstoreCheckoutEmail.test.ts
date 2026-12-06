import assert from "node:assert/strict";
import test from "node:test";

import {
  buildGstoreOrderConfirmationLinks,
  classifyResendSendFailure,
  gstoreOrderConfirmationResendIdempotencyKey,
  isValidCheckoutEmail,
  normalizeCheckoutEmail,
  resolveGstoreOrderConfirmationRecipient,
  suggestCheckoutEmailTypoFix,
} from "./gstoreCheckoutEmail.ts";

test("A. guest checkout with a valid Gmail address", () => {
  const email = normalizeCheckoutEmail(" buyer@gmail.com ");
  assert.equal(email, "buyer@gmail.com");
  assert.equal(isValidCheckoutEmail(email), true);
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: email,
    user_id: null,
  });
  assert.equal(resolved.ok, true);
  if (resolved.ok) {
    assert.equal(resolved.email, "buyer@gmail.com");
    assert.equal(resolved.isGuest, true);
    assert.equal(resolved.source, "order_contact");
  }
});

test("B. guest checkout with another valid email provider", () => {
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: "orders@proton.me",
    user_id: null,
  });
  assert.equal(resolved.ok, true);
  if (resolved.ok) assert.equal(resolved.email, "orders@proton.me");
});

test("C. guest checkout normalizes whitespace around the email address", () => {
  assert.equal(normalizeCheckoutEmail("  team@example.org  "), "team@example.org");
  assert.equal(
    resolveGstoreOrderConfirmationRecipient({
      customer_email: "  team@example.org  ",
      user_id: null,
    }).ok,
    true,
  );
});

test("D. guest checkout rejects gmail.con typo before payment", () => {
  assert.equal(isValidCheckoutEmail("buyer@gmail.con"), false);
  assert.equal(suggestCheckoutEmailTypoFix("buyer@gmail.con"), "buyer@gmail.com");
});

test("D2. guest checkout with an invalid email", () => {
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: "not-an-email",
    user_id: null,
  });
  assert.equal(resolved.ok, false);
  if (!resolved.ok) assert.equal(resolved.reason, "invalid_guest_email");
});

test("E. signed-in checkout with a valid order contact email", () => {
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: "checkout@example.com",
    user_id: "user-uuid",
    authenticatedUserEmail: "auth@example.com",
  });
  assert.equal(resolved.ok, true);
  if (resolved.ok) {
    assert.equal(resolved.source, "order_contact");
    assert.equal(resolved.email, "checkout@example.com");
  }
});

test("F. missing guest email", () => {
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: "   ",
    user_id: null,
  });
  assert.equal(resolved.ok, false);
  if (!resolved.ok) assert.equal(resolved.reason, "missing_guest_email");
});

test("G. guest order email is taken only from order contact (not auth)", () => {
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: "guest@yahoo.com",
    user_id: null,
    authenticatedUserEmail: "someone@gmail.com",
  });
  assert.equal(resolved.ok, true);
  if (resolved.ok) assert.equal(resolved.email, "guest@yahoo.com");
});

test("H. signed-in fallback uses auth email only when order contact is missing", () => {
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: "",
    user_id: "uuid",
    authenticatedUserEmail: "verified@gvrze.com",
  });
  assert.equal(resolved.ok, true);
  if (resolved.ok) assert.equal(resolved.source, "auth_fallback");
});

test("guest confirmation links include guest token for lookup", () => {
  const links = buildGstoreOrderConfirmationLinks({
    origin: "https://gvrze.com",
    orderId: "00000000-0000-4000-8000-000000000001",
    orderNumber: "GV-10034",
    guestToken: "11111111-1111-4111-8111-111111111111",
    isGuest: true,
  });
  assert.match(links.primaryUrl, /^https:\/\/gvrze\.com\/gstore\/order-confirmation\?/);
  assert.doesNotMatch(links.primaryUrl, /\/geostore/);
  assert.match(links.primaryUrl, /guest_token=11111111/);
  assert.match(links.guestLookupNote ?? "", /11111111-1111-4111-8111-111111111111/);
  assert.match(links.guestLookupNote ?? "", /https:\/\/gvrze\.com\/gstore\/order-lookup/);
});

test("J. Resend API permanent suppression is classified", () => {
  const out = classifyResendSendFailure({
    httpStatus: 422,
    body: '{"message":"Recipient is suppressed"}',
  });
  assert.equal(out.permanent, true);
});

test("K. permanent bounce wording is treated as non-retryable", () => {
  const out = classifyResendSendFailure({
    httpStatus: 422,
    body: "hard bounce on recipient",
  });
  assert.equal(out.permanent, true);
});

test("L. suppressed recipient handling via Resend error body", () => {
  const out = classifyResendSendFailure({
    httpStatus: 422,
    body: '{"message":"Contact is in suppression list"}',
  });
  assert.equal(out.permanent, true);
});

test("I. duplicate webhook retries share one Resend idempotency key per order", () => {
  const orderId = "00000000-0000-4000-8000-000000000099";
  assert.equal(
    gstoreOrderConfirmationResendIdempotencyKey(orderId),
    gstoreOrderConfirmationResendIdempotencyKey(orderId),
  );
});

test("payment webhook recipient matches persisted guest contact email", () => {
  const resolved = resolveGstoreOrderConfirmationRecipient({
    customer_email: "webhook-guest@outlook.com",
    user_id: null,
  });
  assert.equal(resolved.ok, true);
  if (resolved.ok) assert.equal(resolved.email, "webhook-guest@outlook.com");
});

test("transient Resend failures are retryable", () => {
  const out = classifyResendSendFailure({
    httpStatus: 500,
    body: "internal error",
  });
  assert.equal(out.permanent, false);
});