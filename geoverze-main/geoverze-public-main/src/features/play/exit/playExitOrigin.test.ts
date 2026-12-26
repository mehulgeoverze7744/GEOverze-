import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isPlayExitDestination,
  parsePlayCategoryParam,
  resolvePlayExitTarget,
} from "./playExitOrigin.ts";

describe("parsePlayCategoryParam", () => {
  it("accepts known catalogue ids", () => {
    assert.equal(parsePlayCategoryParam("emoji-fun"), "emoji-fun");
    assert.equal(parsePlayCategoryParam("countries"), "countries");
  });

  it("rejects empty values", () => {
    assert.equal(parsePlayCategoryParam(""), undefined);
    assert.equal(parsePlayCategoryParam("   "), undefined);
    assert.equal(parsePlayCategoryParam(undefined), undefined);
  });
});

describe("resolvePlayExitTarget", () => {
  it("returns the Solo category listing", () => {
    assert.deepEqual(resolvePlayExitTarget({ mode: "solo", categoryId: "emoji-fun" }), {
      to: "/gaming/search",
      search: { category: "emoji-fun", q: undefined, difficulty: undefined },
    });
  });

  it("returns the PvP create listing for the same category", () => {
    assert.deepEqual(resolvePlayExitTarget({ mode: "pvp", categoryId: "flags" }), {
      to: "/gaming/pvp/create",
      search: { category: "flags" },
    });
  });

  it("returns the Multiplayer create listing for the same category", () => {
    assert.deepEqual(resolvePlayExitTarget({ mode: "multiplayer", categoryId: "capitals" }), {
      to: "/gaming/multiplayer/create",
      search: { category: "capitals" },
    });
  });

  it("falls back to the mode hub when the category is missing", () => {
    assert.deepEqual(resolvePlayExitTarget({ mode: "pvp" }), { to: "/gaming/pvp" });
    assert.deepEqual(resolvePlayExitTarget({ mode: "multiplayer" }), { to: "/gaming/multiplayer" });
    assert.deepEqual(resolvePlayExitTarget({ mode: "solo" }), { to: "/gaming" });
  });
});

describe("isPlayExitDestination", () => {
  it("allows category return paths", () => {
    assert.equal(isPlayExitDestination("/gaming/search"), true);
    assert.equal(isPlayExitDestination("/gaming/pvp/create"), true);
    assert.equal(isPlayExitDestination("/gaming/multiplayer/create"), true);
  });

  it("does not treat an in-match path as an exit destination", () => {
    assert.equal(isPlayExitDestination("/gaming/quiz/solo"), false);
    assert.equal(isPlayExitDestination("/gaming/pvp/room"), false);
  });
});
