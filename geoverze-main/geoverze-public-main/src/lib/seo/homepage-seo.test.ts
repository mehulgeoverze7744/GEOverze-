import assert from "node:assert/strict";
import test from "node:test";

import {
  HOME_DESCRIPTION,
  HOME_TITLE,
} from "./constants.ts";
import { buildPageHead } from "./page-head.ts";
import { websiteJsonLd } from "./json-ld.ts";

test("homepage document title matches branded Google title", () => {
  const head = buildPageHead({
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    pathname: "/",
    ogTitle: HOME_TITLE,
    twitterTitle: HOME_TITLE,
    jsonLd: websiteJsonLd(),
  });
  const titleMeta = head.meta.find((m) => "title" in m) as { title: string };
  assert.equal(titleMeta.title, 'GVRZE (pronounce "G-verze") - GVRZE');
  const desc = head.meta.find((m) => "name" in m && m.name === "description") as {
    content: string;
  };
  assert.match(desc.content, /Discover GVRZE at gvrze\.com/);
});

test("WebSite JSON-LD keeps official name GVRZE", () => {
  const data = websiteJsonLd();
  assert.equal(data.name, "GVRZE");
  assert.deepEqual(data.alternateName, ["GVRZE Official", "gvrze.com"]);
  assert.equal(data.url, "https://gvrze.com/");
});