import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { playBackFallback } from "./playBackNavigation.ts";

describe("playBackFallback", () => {
  it("returns the originating Solo category listing", () => {
    assert.deepEqual(playBackFallback("/ggaming/quiz/solo", { category: "emoji-fun", quiz: "q1" }), {
      to: "/ggaming/search",
      search: { category: "emoji-fun", q: undefined, difficulty: undefined },
    });
  });

  it("returns the originating PvP category create page", () => {
    assert.deepEqual(playBackFallback("/ggaming/pvp/room", { category: "flags", room: "r1" }), {
      to: "/ggaming/pvp/create",
      search: { category: "flags" },
    });
  });

  it("returns the originating Multiplayer category create page", () => {
    assert.deepEqual(
      playBackFallback("/ggaming/multiplayer/room", { category: "capitals", room: "r1" }),
      {
        to: "/ggaming/multiplayer/create",
        search: { category: "capitals" },
      },
    );
  });

  it("falls back to the mode hub when no category is present", () => {
    assert.deepEqual(playBackFallback("/ggaming/pvp/room", { room: "r1" }), { to: "/ggaming/pvp" });
    assert.deepEqual(playBackFallback("/ggaming/multiplayer/room", { room: "r1" }), {
      to: "/ggaming/multiplayer",
    });
  });
});
