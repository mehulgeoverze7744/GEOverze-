import assert from "node:assert/strict";
import { test } from "node:test";

import { site } from "../../../config/site.ts";

import {
  HOME_LETS_PLAY_TO,
  isOfficialYoutubeUrl,
  openHomeDemoVideo,
  resolveHomeDemoVideoUrl,
} from "./homeHeroCtas.ts";

test("LET'S PLAY targets the registered Let's Play hub route", () => {
  assert.equal(HOME_LETS_PLAY_TO, "/play");
});

test("site demo URL is empty until an official video is published", () => {
  assert.equal(site.demoVideoUrl, "");
});

test("resolveHomeDemoVideoUrl returns null for missing or non-YouTube values", () => {
  assert.equal(resolveHomeDemoVideoUrl(""), null);
  assert.equal(resolveHomeDemoVideoUrl("   "), null);
  assert.equal(resolveHomeDemoVideoUrl(undefined), null);
  assert.equal(resolveHomeDemoVideoUrl("https://example.com/watch?v=abc"), null);
  assert.equal(resolveHomeDemoVideoUrl("https://vimeo.com/123"), null);
  assert.equal(resolveHomeDemoVideoUrl("not-a-url"), null);
});

test("resolveHomeDemoVideoUrl accepts official YouTube URLs only", () => {
  assert.equal(isOfficialYoutubeUrl("https://www.youtube.com/watch?v=dQw4w9wg"), true);
  assert.equal(
    resolveHomeDemoVideoUrl("http://youtube.com/watch?v=dQw4w9wg"),
    "https://youtube.com/watch?v=dQw4w9wg",
  );
  assert.equal(
    resolveHomeDemoVideoUrl("https://youtu.be/dQw4w9wg"),
    "https://youtu.be/dQw4w9wg",
  );
  assert.ok(resolveHomeDemoVideoUrl("https://www.youtube.com/embed/dQw4w9wg"));
  assert.ok(resolveHomeDemoVideoUrl("https://www.youtube.com/shorts/dQw4w9wg"));
});

test("openHomeDemoVideo opens the URL in a new tab with noopener", () => {
  const calls: unknown[][] = [];
  openHomeDemoVideo("https://www.youtube.com/watch?v=abc123", ((...args: unknown[]) => {
    calls.push(args);
    return null;
  }) as typeof window.open);
  assert.deepEqual(calls, [["https://www.youtube.com/watch?v=abc123", "_blank", "noopener,noreferrer"]]);
});