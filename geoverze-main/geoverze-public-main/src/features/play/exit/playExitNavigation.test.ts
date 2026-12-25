import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isAllowedPlayFlowNavigation } from "./playExitNavigation.ts";

describe("isAllowedPlayFlowNavigation", () => {
  it("allows quiz result and review without a quit dialog", () => {
    assert.equal(
      isAllowedPlayFlowNavigation("/ggaming/quiz/solo", "/ggaming/quiz/result"),
      true,
    );
    assert.equal(
      isAllowedPlayFlowNavigation("/ggaming/quiz/solo", "/ggaming/quiz/review"),
      true,
    );
  });

  it("still blocks leaving an active quiz for the hub", () => {
    assert.equal(isAllowedPlayFlowNavigation("/ggaming/quiz/solo", "/play"), false);
    assert.equal(isAllowedPlayFlowNavigation("/ggaming/pvp/room", "/ggaming/pvp"), false);
  });
});
