import assert from "node:assert/strict";
import test from "node:test";

import { calcGst } from "./gstConfig.ts";
import { isUpgradeTo, calcClientProration } from "./proration.ts";

test("Basic to Pro is a genuine upgrade", () => {
  assert.equal(isUpgradeTo("basic", "pro"), true);
  assert.equal(isUpgradeTo("pro", "basic"), false);
});

test("fresh Basic-to-Pro month uses ₹399 minus ₹99 credit = ₹300", () => {
  const start = new Date();
  const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
  const result = calcClientProration({
    currentPriceRupees: 99,
    targetPriceRupees: 399,
    periodStartIso: start.toISOString(),
    periodEndIso: end.toISOString(),
  });
  assert.equal(result.creditRupees, 99);
  assert.equal(result.upgradeRupees, 300);
});

test("upgrade charge equals catalog amount with GST disabled", () => {
  const gst = calcGst(300);
  assert.equal(gst.totalRupees, 300);
  assert.equal(gst.gstRupees, 0);
  assert.equal(gst.baseRupees, 300);
});

test("dormant GST extract returns when GST_ENABLED=true", () => {
  const prev = process.env["GST_ENABLED"];
  process.env["GST_ENABLED"] = "true";
  try {
    const gst = calcGst(300);
    assert.equal(gst.totalRupees, 300);
    assert.ok(gst.gstRupees > 0);
    assert.ok(Math.abs(gst.baseRupees + gst.gstRupees - 300) < 0.02);
  } finally {
    if (prev === undefined) delete process.env["GST_ENABLED"];
    else process.env["GST_ENABLED"] = prev;
  }
});
