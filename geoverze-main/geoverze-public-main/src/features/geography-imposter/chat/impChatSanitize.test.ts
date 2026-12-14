import assert from "node:assert/strict";
import test from "node:test";

import { sanitizeImpChatText } from "./impChatSanitize.ts";

test("sanitizeImpChatText strips control characters", () => {
  assert.equal(sanitizeImpChatText("hello\u0000world"), "helloworld");
  assert.equal(sanitizeImpChatText("  geo 🗺️  "), "geo 🗺️");
});
