import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("getMyGstoreOrdersFn scopes queries to the verified session user", () => {
  const src = readFileSync(new URL("./gstoreServerFns.ts", import.meta.url), "utf8");
  const fnBlock = src.split("export const getMyGstoreOrdersFn")[1]?.split("// ──")[0] ?? "";
  assert.match(fnBlock, /requireGstoreSessionUser/);
  assert.match(fnBlock, /\.eq\("user_id", userId\)/);
});

test("getGstoreOrderDetailFn requires user_id match for access_token path", () => {
  const src = readFileSync(new URL("./gstoreServerFns.ts", import.meta.url), "utf8");
  const fnBlock = src.split("export const getGstoreOrderDetailFn")[1]?.split("// ──")[0] ?? "";
  assert.match(fnBlock, /requireGstoreSessionUser/);
  assert.match(fnBlock, /\.eq\("user_id", session\.userId\)/);
});

test("migration hardens gstore_orders customer RLS", () => {
  const sql = readFileSync(
    new URL("../../../../supabase/migrations/20261225210000_gstore_orders_customer_rls_hardening.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /user_id = \(SELECT auth\.uid\(\)\)/);
  assert.match(sql, /DROP POLICY IF EXISTS "Guest users can read own guest orders by token"/);
  assert.doesNotMatch(sql, /customer_email\s*=/i);
});