import assert from "node:assert/strict";
import { test } from "node:test";

import { rewriteLegacyPlayLocation, rewriteLegacyPlayPathname } from "./ggamingPaths.ts";

test("rewriteLegacyPlayPathname maps hub paths", () => {
  assert.equal(rewriteLegacyPlayPathname("/play"), "/ggaming");
  assert.equal(rewriteLegacyPlayPathname("/play/"), "/ggaming");
});

test("rewriteLegacyPlayLocation preserves nested paths and query strings", () => {
  assert.equal(rewriteLegacyPlayPathname("/play/pvp/room"), "/ggaming/pvp/room");
  assert.equal(
    rewriteLegacyPlayLocation({ pathname: "/play/quiz/solo", search: "?quiz=abc" }),
    "/ggaming/quiz/solo?quiz=abc",
  );
});