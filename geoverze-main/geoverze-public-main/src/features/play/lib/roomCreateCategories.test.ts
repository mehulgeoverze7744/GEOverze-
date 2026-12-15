import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ROOM_CREATE_LIVE_GAME_TYPE_IDS,
  getRoomCreateLiveGameTypes,
} from "./roomCreateCategories.ts";

describe("room create categories", () => {
  it("lists Draw & Guess and GeoSus without duplicates", () => {
    const live = getRoomCreateLiveGameTypes();
    const ids = live.map((t) => t.id);
    assert.deepEqual(ids, [...ROOM_CREATE_LIVE_GAME_TYPE_IDS]);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(live.every((t) => t.to));
  });
});