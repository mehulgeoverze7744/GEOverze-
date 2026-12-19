import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

test("migration adds enum overload for smart_reward_is_eligible_product", () => {
  const path = resolve(
    process.cwd(),
    "supabase/migrations/20261219190000_smart_reward_fulfillment_enum_overload.sql",
  );
  const sql = readFileSync(path, "utf8");
  assert.match(sql, /store_product_fulfillment_type/);
  assert.match(sql, /smart_reward_is_eligible_product/);
  assert.match(sql, /p_fulfillment::text/);
});