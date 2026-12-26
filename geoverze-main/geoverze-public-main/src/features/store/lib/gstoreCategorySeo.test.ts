import assert from "node:assert/strict";
import test from "node:test";

import { buildGstoreCategoryHead } from "./gstoreCategorySeo.ts";

test("tshirts category has unique title and keyword-aware description", () => {
  const head = buildGstoreCategoryHead("tshirts");
  const title = (head.meta.find((m) => "title" in m) as { title: string }).title;
  const desc = (head.meta.find((m) => "name" in m && m.name === "description") as {
    content: string;
  }).content;
  assert.match(title, /T-shirts.*Gstore/i);
  assert.match(desc, /graphic T-shirts/i);
  assert.ok(head.scripts && head.scripts.length >= 2);
});