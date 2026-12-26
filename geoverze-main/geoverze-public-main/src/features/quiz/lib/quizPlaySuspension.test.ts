import assert from "node:assert/strict";
import test from "node:test";

import {
  filterPlayablePublishedQuizzes,
  isQuizPlaySuspended,
  SUSPENDED_ADVANCED_GEO_QUIZ_IDS,
} from "./quizPlaySuspension.ts";

test("suspends Expert quizzes such as Pin the Place", () => {
  assert.ok(
    isQuizPlaySuspended({
      id: "q-pin-the-place",
      title: "Pin the Place",
      difficulty: "Expert",
    }),
  );
});

test("keeps regular Easy and Medium quizzes playable", () => {
  assert.equal(
    isQuizPlaySuspended({ id: "q-flag-blitz", title: "Flag Blitz", difficulty: "Easy" }),
    false,
  );
  assert.equal(
    isQuizPlaySuspended({ id: "q-atlas-sprint", title: "Atlas Sprint", difficulty: "Medium" }),
    false,
  );
});

test("keeps non-coordinate Medium quizzes playable", () => {
  assert.equal(
    isQuizPlaySuspended({
      id: "q-cap-capital-latitude",
      title: "Capital Latitude",
      difficulty: "Medium",
    }),
    false,
  );
});

test("suspends Hard coordinate and elite packs", () => {
  assert.ok(
    isQuizPlaySuspended({
      id: "q-cap-capital-coordinates",
      title: "Capital Coordinates",
      difficulty: "Hard",
    }),
  );
  assert.ok(
    isQuizPlaySuspended({
      id: "q-latitude-longitude-elite",
      title: "Latitude & Longitude Elite",
      difficulty: "Hard",
    }),
  );
  assert.ok(
    isQuizPlaySuspended({
      id: "q-nat-cryptic-biomes",
      title: "Cryptic Biomes",
      difficulty: "Hard",
    }),
  );
});

test("keeps Easy gauntlet-style quizzes playable", () => {
  assert.equal(
    isQuizPlaySuspended({
      id: "q-mix-the-geo-gauntlet",
      title: "The Geo Gauntlet",
      difficulty: "Easy",
    }),
    false,
  );
});

test("suspends Hard gauntlet and obscure sets", () => {
  assert.ok(
    isQuizPlaySuspended({
      id: "q-map-surveyor-s-gauntlet",
      title: "Surveyor's Gauntlet",
      difficulty: "Hard",
    }),
  );
  assert.ok(
    isQuizPlaySuspended({
      id: "q-flg-obscure-standards",
      title: "Obscure Standards",
      difficulty: "Hard",
    }),
  );
});

test("filter removes suspended rows from a catalogue slice", () => {
  const catalog = [
    { id: "q-flag-blitz", title: "Flag Blitz", difficulty: "Easy" },
    { id: "q-pin-the-place", title: "Pin the Place", difficulty: "Expert" },
  ];
  const playable = filterPlayablePublishedQuizzes(catalog);
  assert.deepEqual(playable.map((q) => q.id), ["q-flag-blitz"]);
});

test("documents advanced geography pack ids", () => {
  assert.equal(SUSPENDED_ADVANCED_GEO_QUIZ_IDS.length, 6);
});