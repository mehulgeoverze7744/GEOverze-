import assert from "node:assert/strict";
import test from "node:test";

import { gstEnabled, gstUiEnabled, parseGstEnabledFlag } from "./gstEnabled.ts";

test("GST_ENABLED defaults to false and only true enables it", () => {
  assert.equal(parseGstEnabledFlag(undefined), false);
  assert.equal(parseGstEnabledFlag(""), false);
  assert.equal(parseGstEnabledFlag("false"), false);
  assert.equal(parseGstEnabledFlag("TRUE"), true);
  assert.equal(parseGstEnabledFlag("true"), true);
});

test("gstEnabled follows process.env.GST_ENABLED and ignores other values", () => {
  const prev = process.env["GST_ENABLED"];
  try {
    delete process.env["GST_ENABLED"];
    assert.equal(gstEnabled(), false);
    assert.equal(gstUiEnabled(), false);
    process.env["GST_ENABLED"] = "true";
    assert.equal(gstEnabled(), true);
    process.env["GST_ENABLED"] = "false";
    assert.equal(gstEnabled(), false);
  } finally {
    if (prev === undefined) delete process.env["GST_ENABLED"];
    else process.env["GST_ENABLED"] = prev;
  }
});
