import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { featuredHeroDestination } from "./featuredHeroDestination.ts";

describe("featuredHeroDestination", () => {
  it("sends GeoSus to the GeoSus game", () => {
    assert.deepEqual(
      featuredHeroDestination({ action: { kind: "route", to: "/play/geosus" } }),
      { to: "/play/geosus" },
    );
  });

  it("sends Draw & Guess to its own game", () => {
    assert.deepEqual(
      featuredHeroDestination({ action: { kind: "route", to: "/play/draw-guess" } }),
      { to: "/play/draw-guess" },
    );
  });

  it("sends Fun Emoji Quiz to the emoji category listing", () => {
    assert.deepEqual(
      featuredHeroDestination({
        action: {
          kind: "route",
          to: "/play/search",
          search: { q: undefined, category: "emoji-fun" },
        },
      }),
      { to: "/play/search", search: { q: undefined, category: "emoji-fun" } },
    );
  });

  it("sends catalog quiz banners to that quiz's lobby", () => {
    assert.deepEqual(
      featuredHeroDestination({ action: { kind: "quiz", quizId: "q-flag-blitz" } }),
      { to: "/play/quiz", search: { quiz: "q-flag-blitz" } },
    );
  });

  it("gives each banner its own destination", () => {
    const destinations = [
      featuredHeroDestination({ action: { kind: "route", to: "/play/geosus" } }),
      featuredHeroDestination({ action: { kind: "route", to: "/play/draw-guess" } }),
      featuredHeroDestination({ action: { kind: "quiz", quizId: "q-a" } }),
      featuredHeroDestination({ action: { kind: "quiz", quizId: "q-b" } }),
    ].map((dest) => JSON.stringify(dest));
    assert.equal(new Set(destinations).size, destinations.length);
  });
});
