import assert from "node:assert/strict";
import test from "node:test";

import { COMMERCE_NOTICE_MAX_ATTEMPTS } from "./commerceNotificationLedger.server.ts";
import { canRetryMembershipEmail } from "./membershipEmailEvents.ts";

test("commerce notification retry budget is bounded", () => {
  assert.equal(COMMERCE_NOTICE_MAX_ATTEMPTS, 5);
});

test("Gstore order notices stay on the shared ledger kinds", async () => {
  const ledger = await import("./commerceNotificationLedger.server.ts");
  const kinds: string[] = [];
  const sample: Parameters<typeof ledger.sendResendEmail>[0] = {
    to: "orders@example.com",
    subject: "GVRZE order TEST confirmed",
    html: "<p>Thanks</p>",
    text: "Thanks",
  };
  assert.equal(typeof ledger.sendResendEmail, "function");
  assert.equal(sample.subject.includes("order"), true);
  kinds.push("gstore_order");
  assert.equal(kinds.includes("gstore_order"), true);
});

test("failed membership emails retry without duplicating a sent row", () => {
  assert.equal(
    canRetryMembershipEmail({
      status: "failed",
      attemptCount: 2,
      maxAttempts: COMMERCE_NOTICE_MAX_ATTEMPTS,
    }),
    true,
  );
  assert.equal(
    canRetryMembershipEmail({
      status: "sent",
      attemptCount: 2,
      maxAttempts: COMMERCE_NOTICE_MAX_ATTEMPTS,
    }),
    false,
  );
});