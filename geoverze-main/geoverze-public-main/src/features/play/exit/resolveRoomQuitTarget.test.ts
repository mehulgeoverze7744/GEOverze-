import assert from "node:assert/strict";
import test from "node:test";

import { resolveRoomQuitTarget } from "./resolveRoomQuitTarget.ts";

test("room quit defaults to mode hub", () => {
  assert.deepEqual(resolveRoomQuitTarget({ mode: "pvp" }), { to: "/ggaming/pvp" });
  assert.deepEqual(resolveRoomQuitTarget({ mode: "multiplayer" }), { to: "/ggaming/multiplayer" });
});

test("room quit can still return category create when requested", () => {
  const target = resolveRoomQuitTarget({
    mode: "pvp",
    categoryId: "countries",
    destination: "category",
  });
  assert.deepEqual(target, { to: "/ggaming/pvp/create", search: { category: "countries" } });
});

test("hub quit avoids room URL that would re-trigger exit blockers", () => {
  const hub = resolveRoomQuitTarget({ mode: "pvp", destination: "hub" });
  assert.equal(hub.to, "/ggaming/pvp");
  assert.notEqual(hub.to, "/ggaming/pvp/room");
});