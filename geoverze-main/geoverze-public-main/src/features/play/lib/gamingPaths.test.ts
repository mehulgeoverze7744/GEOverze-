import assert from "node:assert/strict";
import { test } from "node:test";

import {
  rewriteLegacyGgamingPathname,
  rewriteLegacyPlayLocation,
  rewriteLegacyPlayPathname,
} from "./gamingPaths.ts";

test("rewriteLegacyPlayPathname maps hub paths", () => {
  assert.equal(rewriteLegacyPlayPathname("/play"), "/gaming");
  assert.equal(rewriteLegacyPlayPathname("/play/"), "/gaming");
});

test("rewriteLegacyGgamingPathname maps legacy Ggaming URLs", () => {
  assert.equal(rewriteLegacyGgamingPathname("/ggaming"), "/gaming");
  assert.equal(rewriteLegacyGgamingPathname("/ggaming/pvp"), "/gaming/pvp");
});

test("rewriteLegacyPlayLocation preserves nested paths and query strings", () => {
  assert.equal(rewriteLegacyPlayPathname("/play/pvp/room"), "/gaming/pvp/room");
  assert.equal(
    rewriteLegacyPlayLocation({ pathname: "/play/quiz/solo", search: "?quiz=abc" }),
    "/gaming/quiz/solo?quiz=abc",
  );
});