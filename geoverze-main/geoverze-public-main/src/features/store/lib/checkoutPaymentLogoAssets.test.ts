import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { CHECKOUT_PAYMENT_LOGO_ASSETS } from "./checkoutPaymentLogoAssets.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const publicRoot = path.join(repoRoot, "public");

test("checkout payment logo files exist on disk", () => {
  for (const asset of Object.values(CHECKOUT_PAYMENT_LOGO_ASSETS)) {
    const relative = asset.src.replace(/^\//, "");
    const full = path.join(publicRoot, ...relative.split("/"));
    assert.ok(fs.existsSync(full), `missing asset: ${asset.src}`);
    assert.ok(fs.statSync(full).size > 0, `empty asset: ${asset.src}`);
  }
  assert.equal(Object.keys(CHECKOUT_PAYMENT_LOGO_ASSETS).length, 7);
});