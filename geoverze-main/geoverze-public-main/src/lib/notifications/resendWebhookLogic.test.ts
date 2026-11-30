import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import {
  extractResendEmailId,
  resolveResendDeliveryStatus,
  verifyResendWebhookSignature,
} from "./resendWebhookLogic.ts";

test("Resend event types map to delivery statuses", () => {
  assert.equal(resolveResendDeliveryStatus("email.delivered"), "delivered");
  assert.equal(resolveResendDeliveryStatus("email.bounced"), "bounced");
  assert.equal(resolveResendDeliveryStatus("email.failed"), "failed");
  assert.equal(resolveResendDeliveryStatus("email.sent"), null);
});

test("Resend webhook signatures verify against the raw body", () => {
  const secret = `whsec_${Buffer.from("membership-email-secret").toString("base64")}`;
  const rawBody = JSON.stringify({ type: "email.delivered", data: { email_id: "re_123" } });
  const svixId = "msg_1";
  const svixTimestamp = "1733010000";
  const key = Buffer.from("membership-email-secret");
  const signature = createHmac("sha256", key)
    .update(`${svixId}.${svixTimestamp}.${rawBody}`)
    .digest("base64");

  assert.equal(
    verifyResendWebhookSignature({
      secret,
      rawBody,
      svixId,
      svixTimestamp,
      svixSignature: `v1,${signature}`,
      nowSeconds: 1733010000,
    }),
    true,
  );
  assert.equal(
    verifyResendWebhookSignature({
      secret,
      rawBody,
      svixId,
      svixTimestamp,
      svixSignature: "v1,aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa=",
      nowSeconds: 1733010000,
    }),
    false,
  );
  assert.equal(extractResendEmailId({ data: { email_id: "re_123" } }), "re_123");
});
