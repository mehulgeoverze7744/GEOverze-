import assert from "node:assert/strict";
import test from "node:test";

import { buildPageHead } from "./page-head.ts";

test("buildPageHead sets canonical and brand OG image", () => {
  const head = buildPageHead({
    title: "Test — GVRZE",
    description: "Test description for GVRZE.",
    pathname: "/pricing",
  });
  const canonical = head.links.find((l) => l.rel === "canonical");
  assert.equal(canonical?.href, "https://gvrze.com/pricing");
  const ogImage = head.meta.find(
    (m) => "property" in m && m.property === "og:image",
  ) as { content: string };
  assert.ok(ogImage.content.includes("gvrze.com"));
  const robots = head.meta.find((m) => "name" in m && m.name === "robots") as { content: string };
  assert.equal(robots.content, "index, follow");
});

test("buildPageHead supports noindex", () => {
  const head = buildPageHead({
    title: "Checkout",
    description: "Private",
    pathname: "/gstore/checkout",
    robots: "noindex",
  });
  const robots = head.meta.find((m) => "name" in m && m.name === "robots") as { content: string };
  assert.equal(robots.content, "noindex");
});