import assert from "node:assert/strict";
import test from "node:test";

import { HOME_TITLE } from "./constants.ts";
import {
  PRIMARY_SECTION_URLS,
  SECTION_SEO,
  buildSectionPageHead,
} from "./section-seo.ts";

test("primary section URLs match sitelink targets", () => {
  assert.equal(PRIMARY_SECTION_URLS.gaming, "/gaming");
  assert.equal(PRIMARY_SECTION_URLS.gstore, "/gstore");
  assert.equal(PRIMARY_SECTION_URLS.glibrary, "/glibrary");
  assert.equal(PRIMARY_SECTION_URLS.pricing, "/pricing");
  assert.equal(PRIMARY_SECTION_URLS.createAccount, "/auth/signup");
});

test("section pages use unique titles and indexable defaults", () => {
  for (const key of Object.keys(SECTION_SEO) as (keyof typeof SECTION_SEO)[]) {
    const head = buildSectionPageHead(key);
    const title = (head.meta.find((m) => "title" in m) as { title: string }).title;
    const robots = (head.meta.find((m) => "name" in m && m.name === "robots") as {
      content: string;
    }).content;
    assert.equal(title, SECTION_SEO[key].title);
    assert.equal(robots, "index, follow");
    assert.ok(head.scripts && head.scripts.length >= 2);
  }
});

test("homepage title constant unchanged for branded search", () => {
  assert.equal(HOME_TITLE, 'GVRZE (pronounce "G-verze") - GVRZE');
});