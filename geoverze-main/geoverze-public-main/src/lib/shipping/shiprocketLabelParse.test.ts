import assert from "node:assert/strict";
import test from "node:test";

import { parseShiprocketGenerateLabelResponse } from "./shiprocketLabelParse.server.ts";

test("GV-10051 production label_response is a failed create (not a missing URL field)", () => {
  const parsed = parseShiprocketGenerateLabelResponse({
    response: "error while creating label",
    label_created: 0,
  });
  assert.equal(parsed.outcome, "failed");
  assert.equal(parsed.labelUrl, null);
  assert.equal(parsed.message, "error while creating label");
  assert.equal(parsed.labelCreated, 0);
});

test("Shiprocket success contract returns label_url when label_created is 1", () => {
  const parsed = parseShiprocketGenerateLabelResponse({
    label_created: 1,
    label_url:
      "https://kr-shipmultichannel.s3.ap-southeast-1.amazonaws.com/labels/shipping-label-16104408.pdf",
    response: "Label has been created and uploaded successfully!",
    not_created: [],
  });
  assert.equal(parsed.outcome, "created");
  assert.ok(parsed.labelUrl?.includes("shipping-label"));
});

test("label_created 1 without label_url is failed", () => {
  const parsed = parseShiprocketGenerateLabelResponse({
    label_created: 1,
    response: "Label has been created and uploaded successfully!",
    not_created: [],
  });
  assert.equal(parsed.outcome, "failed");
  assert.match(parsed.message, /label_url|Label has been created/i);
});