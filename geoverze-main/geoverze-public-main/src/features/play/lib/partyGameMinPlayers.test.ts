import assert from "node:assert/strict";
import test from "node:test";

import { PARTY_GAME_MIN_PLAYERS } from "./partyGameMinPlayers.ts";

test("party live games require at least two players to start", () => {
  assert.equal(PARTY_GAME_MIN_PLAYERS, 2);
});