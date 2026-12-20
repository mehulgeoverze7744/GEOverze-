import assert from "node:assert/strict";
import test from "node:test";

import { extractShiprocketLabelUrl } from "./shiprocketLabelExtract.server.ts";

test("extractShiprocketLabelUrl reads official file_url field", () => {
  const url = extractShiprocketLabelUrl({
    file_url: "https://cdn.shiprocket.in/signed/label.pdf",
  });
  assert.equal(url, "https://cdn.shiprocket.in/signed/label.pdf");
});

test("extractShiprocketLabelUrl finds nested label_url", () => {
  const url = extractShiprocketLabelUrl({
    label_url: "https://cdn.shiprocket.in/labels/x.pdf",
  });
  assert.equal(url, "https://cdn.shiprocket.in/labels/x.pdf");
});

test("extractShiprocketLabelUrl returns null for unexpected shapes", () => {
  assert.equal(extractShiprocketLabelUrl({}), null);
  assert.equal(extractShiprocketLabelUrl("text"), null);
});