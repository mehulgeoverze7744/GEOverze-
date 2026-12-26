import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { featuredHeroDestination } from "./featuredHeroDestination.ts";

describe("featuredHeroDestination", () => {
  it("sends GeoSus to the GeoSus game", () => {
    assert.deepEqual(
      featuredHeroDestination({ action: { kind: "route", to: "/gaming/geosus" } }),
      { to: "/gaming/geosus" },
    );
  });

  it("sends Draw & Guess to its own game", () => {
    assert.deepEqual(
      featuredHeroDestination({ action: { kind: "route", to: "/gaming/draw-guess" } }),
      { to: "/gaming/draw-guess" },
    );
  });

  it("sends Fun Emoji Quiz to the emoji category listing", () => {
    assert.deepEqual(
      featuredHeroDestination({
        action: {
          kind: "route",
          to: "/gaming/search",
          search: { q: undefined, category: "emoji-fun" },
        },
      }),
      { to: "/gaming/search", search: { q: undefined, category: "emoji-fun" } },
    );
  });

  it("sends catalog quiz banners to that quiz's lobby", () => {
    assert.deepEqual(
      featuredHeroDestination({ action: { kind: "quiz", quizId: "q-flag-blitz" } }),
      { to: "/gaming/quiz", search: { quiz: "q-flag-blitz" } },
    );
  });

  it("gives each banner its own destination", () => {
    const destinations = [
      featuredHeroDestination({ action: { kind: "route", to: "/gaming/geosus" } }),
      featuredHeroDestination({ action: { kind: "route", to: "/gaming/draw-guess" } }),
      featuredHeroDestination({ action: { kind: "quiz", quizId: "q-a" } }),
      featuredHeroDestination({ action: { kind: "quiz", quizId: "q-b" } }),
    ].map((dest) => JSON.stringify(dest));
    assert.equal(new Set(destinations).size, destinations.length);
  });
});
