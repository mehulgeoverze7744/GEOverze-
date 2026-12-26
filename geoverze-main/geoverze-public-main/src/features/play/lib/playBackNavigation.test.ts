import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { playBackFallback } from "./playBackNavigation.ts";

describe("playBackFallback", () => {
  it("returns the originating Solo category listing", () => {
    assert.deepEqual(playBackFallback("/gaming/quiz/solo", { category: "emoji-fun", quiz: "q1" }), {
      to: "/gaming/search",
      search: { category: "emoji-fun", q: undefined, difficulty: undefined },
    });
  });

  it("returns the originating PvP category create page", () => {
    assert.deepEqual(playBackFallback("/gaming/pvp/room", { category: "flags", room: "r1" }), {
      to: "/gaming/pvp/create",
      search: { category: "flags" },
    });
  });

  it("returns the originating Multiplayer category create page", () => {
    assert.deepEqual(
      playBackFallback("/gaming/multiplayer/room", { category: "capitals", room: "r1" }),
      {
        to: "/gaming/multiplayer/create",
        search: { category: "capitals" },
      },
    );
  });

  it("falls back to the mode hub when no category is present", () => {
    assert.deepEqual(playBackFallback("/gaming/pvp/room", { room: "r1" }), { to: "/gaming/pvp" });
    assert.deepEqual(playBackFallback("/gaming/multiplayer/room", { room: "r1" }), {
      to: "/gaming/multiplayer",
    });
  });
});
