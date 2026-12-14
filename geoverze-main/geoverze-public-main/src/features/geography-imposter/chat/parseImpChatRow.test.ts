import assert from "node:assert/strict";
import test from "node:test";

import { parseImpChatRow } from "./parseImpChatRow.ts";

test("parseImpChatRow nested reply_to from room state", () => {
  const row = parseImpChatRow({
    id: "a",
    user_id: "u1",
    body: "yo",
    created_at: "2026-01-01T00:00:00Z",
    kind: "reply",
    reply_to: { id: "b", user_id: "u2", body_preview: "hi" },
  });
  assert.equal(row?.kind, "reply");
  assert.equal(row?.reply_to?.id, "b");
});

test("parseImpChatRow flat realtime columns", () => {
  const row = parseImpChatRow({
    id: "a",
    user_id: "u1",
    body: "",
    created_at: "2026-01-01T00:00:00Z",
    kind: "sticker",
    sticker_id: "game-sus",
    reply_to_id: "b",
    reply_to_user_id: "u2",
    reply_to_body_preview: "[Sticker]",
  });
  assert.equal(row?.kind, "sticker");
  assert.equal(row?.sticker_id, "game-sus");
  assert.equal(row?.reply_to?.body_preview, "[Sticker]");
});
