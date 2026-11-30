import assert from "node:assert/strict";
import test from "node:test";

import {
  BASICS_MULTI_COLOR_PARENT_SLUGS,
  buildCatalogStorefrontTees,
  parentSlugFromColorVariant,
} from "./storefront-basics-color-variants.ts";
import { STOREFRONT_TEE_SOURCE } from "./storefront-product-data.ts";

test("BASICS expands to one product per colour without colour selectors", () => {
  const catalog = buildCatalogStorefrontTees(STOREFRONT_TEE_SOURCE);
  const basicsVariants = catalog.filter((tee) => parentSlugFromColorVariant(tee.id));

  assert.equal(basicsVariants.length, 10);
  for (const tee of basicsVariants) {
    assert.notEqual(tee.enableColorSelector, true);
    assert.equal(tee.colors, undefined);
    assert.ok(tee.defaultColour);
    assert.ok(tee.name.includes("—"));
    assert.match(tee.image.src, new RegExp(tee.defaultColour!.id.replace(/-/g, "[-\\w]*")));
  }

  for (const parent of BASICS_MULTI_COLOR_PARENT_SLUGS) {
    assert.equal(
      catalog.some((tee) => tee.id === parent),
      false,
      `composite parent ${parent} must not appear in live catalogue`,
    );
  }
});

test("BASICS colour variants use unique listing thumbnails", () => {
  const targets = [
    "vanta-midnight",
    "vanta-sage",
    "monogram-starlight",
    "monogram-espresso",
    "earthform-obsidian",
    "earthform-umber",
    "flux-crimson",
    "flux-obsidian",
    "vertical-pacific-teal",
    "vertical-bordeaux",
  ] as const;
  const catalog = buildCatalogStorefrontTees(STOREFRONT_TEE_SOURCE);
  const sources = targets.map((id) => catalog.find((tee) => tee.id === id));
  assert.ok(sources.every(Boolean));
  const uniqueSrc = new Set(sources.map((tee) => tee!.image.src));
  assert.equal(uniqueSrc.size, targets.length);
  for (const tee of sources) {
    assert.ok(
      /-(midnight|sage|starlight|espresso|obsidian|umber|crimson|pacific-teal|bordeaux)/.test(
        tee!.image.src,
      ),
      tee!.image.src,
    );
  }
});

test("vanta-midnight is listed as a separate BASICS colour variant", () => {
  const catalog = buildCatalogStorefrontTees(STOREFRONT_TEE_SOURCE);
  const midnight = catalog.find((tee) => tee.id === "vanta-midnight");
  const sage = catalog.find((tee) => tee.id === "vanta-sage");
  assert.ok(midnight);
  assert.ok(sage);
  assert.equal(midnight!.name, "VANTA — Midnight");
  assert.equal(sage!.name, "VANTA — Sage");
  assert.notEqual(midnight!.image.src, sage!.image.src);
  assert.match(midnight!.image.src, /vanta-midnight-back-angled/);
});

test("listing thumbnails use colour-specific back graphic assets", () => {
  const catalog = buildCatalogStorefrontTees(STOREFRONT_TEE_SOURCE);
  const starlight = catalog.find((tee) => tee.id === "monogram-starlight");
  const pacificTeal = catalog.find((tee) => tee.id === "vertical-pacific-teal");
  assert.ok(starlight);
  assert.ok(pacificTeal);
  assert.match(starlight!.image.src, /monogram-starlight-back-graphic/);
  assert.match(pacificTeal!.image.src, /vertical-pacific-teal-back-graphic/);
});

test("flux-obsidian listing thumbnail is the back product view", () => {
  const catalog = buildCatalogStorefrontTees(STOREFRONT_TEE_SOURCE);
  const obsidian = catalog.find((tee) => tee.id === "flux-obsidian");
  assert.ok(obsidian);
  assert.match(obsidian!.image.src, /flux-obsidian-back\.jpg$/);
  assert.equal(obsidian!.gallery[0]?.src.includes("flux-obsidian-front"), true);
  assert.equal(obsidian!.gallery[1]?.src.includes("flux-obsidian-back"), true);
  assert.equal(obsidian!.gallery[2]?.src.includes("flux-obsidian-model"), true);
});