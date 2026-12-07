import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { verifyCashfreeWebhookSignature } from "./cashfreeCrypto.ts";

test("valid Cashfree HMAC signature is accepted", () => {
  const secret = "cf_test_secret";
  const timestamp = "1710000000";
  const rawBody = '{"type":"PAYMENT_SUCCESS_WEBHOOK"}';
  const signature = createHmac("sha256", secret).update(`${timestamp}${rawBody}`).digest("base64");
  assert.equal(
    verifyCashfreeWebhookSignature({ clientSecret: secret, rawBody, signature, timestamp }),
    true,
  );
});

test("invalid Cashfree signature is rejected", () => {
  assert.equal(
    verifyCashfreeWebhookSignature({
      clientSecret: "cf_test_secret",
      rawBody: '{"type":"PAYMENT_SUCCESS_WEBHOOK"}',
      signature: "not-a-valid-signature========",
      timestamp: "1710000000",
    }),
    false,
  );
});

test("missing timestamp or signature is rejected", () => {
  assert.equal(
    verifyCashfreeWebhookSignature({
      clientSecret: "secret",
      rawBody: "{}",
      signature: "",
      timestamp: "1",
    }),
    false,
  );
});
