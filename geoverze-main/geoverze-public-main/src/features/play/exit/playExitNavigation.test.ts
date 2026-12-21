import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isAllowedPlayFlowNavigation } from "./playExitNavigation.ts";

describe("isAllowedPlayFlowNavigation", () => {
  it("allows quiz result and review without a quit dialog", () => {
    assert.equal(
      isAllowedPlayFlowNavigation("/play/quiz/solo", "/play/quiz/result"),
      true,
    );
    assert.equal(
      isAllowedPlayFlowNavigation("/play/quiz/solo", "/play/quiz/review"),
      true,
    );
  });

  it("still blocks leaving an active quiz for the hub", () => {
    assert.equal(isAllowedPlayFlowNavigation("/play/quiz/solo", "/play"), false);
    assert.equal(isAllowedPlayFlowNavigation("/play/pvp/room", "/play/pvp"), false);
  });
});
