import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  buildGuestOrderEmailAccessBlock,
  buildGuestOrderLookupUrl,
} from "./gstoreGuestOrderAccess.ts";
import { guestTokensEqual } from "./gstoreGuestTokenCompare.ts";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

test("1. guest order lookup URL encodes order number and token", () => {
  const url = buildGuestOrderLookupUrl({
    origin: "https://gvrze.com",
    orderNumber: "GV-10038",
    guestToken: "11111111-1111-4111-8111-111111111111",
  });
  assert.match(url, /^https:\/\/gvrze\.com\/gstore\/order-lookup\?/);
  assert.doesNotMatch(url, /\/geostore/);
  assert.match(url, /order_number=GV-10038/);
  assert.match(url, /guest_token=11111111/);
});

test("2. unique tokens are independent strings", () => {
  const a = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const b = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  assert.notEqual(a, b);
  assert.equal(guestTokensEqual(a, a), true);
  assert.equal(guestTokensEqual(a, b), false);
});

test("6. confirmation email includes token in HTML and plain text", () => {
  const block = buildGuestOrderEmailAccessBlock({
    origin: "https://gvrze.com",
    orderId: "00000000-0000-4000-8000-000000000038",
    orderNumber: "GV-10038",
    guestToken: "11111111-1111-4111-8111-111111111111",
    escapeHtml,
  });
  assert.match(block.plainTextBlock, /11111111-1111-4111-8111-111111111111/);
  assert.match(block.plainTextBlock, /GV-10038/);
  assert.match(block.htmlBlock, /11111111-1111-4111-8111-111111111111/);
  assert.match(block.htmlBlock, /Track my order/);
});

test("7. plain-text email includes lookup instructions", () => {
  const block = buildGuestOrderEmailAccessBlock({
    origin: "https://gvrze.com",
    orderId: "oid",
    orderNumber: "GV-1",
    guestToken: "tok",
    escapeHtml,
  });
  assert.match(block.plainTextBlock, /order number and access token/i);
});

test("9. incorrect token comparison fails", () => {
  assert.equal(guestTokensEqual("aa", "ab"), false);
});

test("guest tokens are not embedded in lookup URL without a token", () => {
  const url = buildGuestOrderLookupUrl({ origin: "https://gvrze.com", orderNumber: "GV-9" });
  assert.doesNotMatch(url, /guest_token=/);
});

test("11. payment confirmation RPC does not assign guest_token on pay", () => {
  const sql = readFileSync(
    new URL("../../../../supabase/migrations/20261106270000_gstore_guest_checkout.sql", import.meta.url),
    "utf8",
  );
  const fnBody = sql.split("confirm_gstore_payment_guest")[1] ?? "";
  assert.doesNotMatch(fnBody, /UPDATE[\s\S]*?gstore_orders[\s\S]*?guest_token\s*=/i);
});

test("14. commerce resend log line does not embed guest tokens", () => {
  const ledger = readFileSync(
    new URL("../../../lib/notifications/commerceNotificationLedger.server.ts", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(ledger, /guest_token/);
});