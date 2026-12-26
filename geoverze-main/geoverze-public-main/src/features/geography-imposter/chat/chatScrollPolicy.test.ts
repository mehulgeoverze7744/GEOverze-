import assert from "node:assert/strict";
import test from "node:test";

import { shouldAutoScrollChatOnUpdate } from "./chatScrollPolicy.ts";

test("shouldAutoScrollChatOnUpdate keeps position when others message and user scrolled up", () => {
  assert.equal(
    shouldAutoScrollChatOnUpdate({
      messageCountGrew: true,
      stickToBottom: false,
      lastMessageUserId: "other-user",
      myUserId: "me",
    }),
    false,
  );
});

test("shouldAutoScrollChatOnUpdate scrolls when user sent the new message", () => {
  assert.equal(
    shouldAutoScrollChatOnUpdate({
      messageCountGrew: true,
      stickToBottom: false,
      lastMessageUserId: "me",
      myUserId: "me",
    }),
    true,
  );
});

test("shouldAutoScrollChatOnUpdate scrolls when pinned to bottom", () => {
  assert.equal(
    shouldAutoScrollChatOnUpdate({
      messageCountGrew: true,
      stickToBottom: true,
      lastMessageUserId: "other-user",
      myUserId: "me",
    }),
    true,
  );
});