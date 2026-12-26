import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ACCESSORIES_STICKER_SLUGS,
  comingSoonRewardPurchaseMessage,
  EDEN_TEE_PRODUCT_SLUG,
  GTA_VI_REWARD_CREDITS,
  isCatalogueRewardPurchasable,
  isComingSoonRewardSlug,
  isLookbookProduct,
  isPurchaseLockedProduct,
  isRetiredProductSlug,
  isSlugAvailableForSale,
  isStorefrontDiscoveryHiddenSlug,
  isStorefrontDiscoverableSlug,
  isStorefrontUnlistedSlug,
  RETIRED_PRODUCT_SLUGS,
  TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS,
  TEMPORARILY_UNLISTED_PRODUCT_SLUGS,
} from "./catalogAvailability.ts";
import { STOREFRONT_TEES } from "../storefront/storefront-product-data.ts";

describe("Gstore catalog availability", () => {
  it("retires legacy sticker packs and Midnight Black tee", () => {
    assert.equal(isRetiredProductSlug("flag-sticker-pack"), true);
    assert.equal(isRetiredProductSlug("continent-sticker-set"), true);
    assert.equal(isRetiredProductSlug("midnight-black-tshirt"), true);
    assert.equal(isRetiredProductSlug("vintage-expedition-sticker-collection"), true);
    assert.equal(isRetiredProductSlug("the-cartographers-collection"), true);
    assert.equal(isRetiredProductSlug("theme-deep-space"), true);
    assert.equal(isRetiredProductSlug("avatar-navigator"), true);
    assert.ok(RETIRED_PRODUCT_SLUGS.size >= 12);
    assert.equal(isRetiredProductSlug("flags-of-the-world-pack"), true);
    assert.equal(isRetiredProductSlug("frame-bronze-meridian"), true);
    assert.equal(isPurchaseLockedProduct({ slug: "flag-sticker-pack", category: "stickers" }), true);
    assert.equal(isSlugAvailableForSale("flag-sticker-pack", "accessories"), false);
    assert.equal(isSlugAvailableForSale("vintage-expedition-sticker-collection", "accessories"), false);
  });

  it("keeps live sticker collections purchasable on Accessories", () => {
    assert.deepEqual(ACCESSORIES_STICKER_SLUGS, [
      "different-by-default",
      "off-the-map",
      "main-character-energy",
      "the-random-archive",
    ]);
    for (const slug of ACCESSORIES_STICKER_SLUGS) {
      assert.equal(isRetiredProductSlug(slug), false);
      assert.equal(isLookbookProduct({ slug, category: "stickers" }), false);
      assert.equal(isPurchaseLockedProduct({ slug, category: "stickers" }), false);
      assert.equal(isSlugAvailableForSale(slug, "accessories"), true);
    }
  });

  it("temporarily unlists the EDEN PRIME tee from the public storefront", () => {
    assert.equal(EDEN_TEE_PRODUCT_SLUG, "eden");
    assert.ok(TEMPORARILY_UNLISTED_PRODUCT_SLUGS.includes(EDEN_TEE_PRODUCT_SLUG));
    assert.equal(isStorefrontUnlistedSlug("eden"), true);
    assert.equal(isStorefrontDiscoverableSlug("eden"), false);
    assert.equal(isPurchaseLockedProduct({ slug: "eden", category: "tshirts" }), true);
    assert.equal(isSlugAvailableForSale("eden", "tshirts"), false);
    assert.equal(isRetiredProductSlug("eden"), false);
    const eden = STOREFRONT_TEES.find((tee) => tee.id === "eden");
    assert.ok(eden);
    assert.equal(eden!.name, "EDEN");
  });

  it("does not lock storefront T-shirts except temporarily discovery-hidden Monogram colourways", () => {
    assert.ok(STOREFRONT_TEES.every((tee) => tee.id !== "midnight-black-tshirt"));
    assert.ok(STOREFRONT_TEES.some((tee) => tee.id === "ignite"));
    assert.ok(STOREFRONT_TEES.some((tee) => tee.id === "eden"));
    assert.ok(STOREFRONT_TEES.some((tee) => tee.id === "orbit-tshirt"));
    assert.ok(STOREFRONT_TEES.some((tee) => tee.id === "pace"));
    assert.ok(STOREFRONT_TEES.some((tee) => tee.id === "eclipse"));
  });

  it("hides Monogram colour variants from discovery while keeping PDP slugs and blocking checkout", () => {
    assert.deepEqual(TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS, [
      "monogram-starlight",
      "monogram-espresso",
    ]);
    for (const slug of TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS) {
      const tee = STOREFRONT_TEES.find((row) => row.id === slug);
      assert.ok(tee, slug);
      if (slug === "monogram-starlight") {
        assert.equal(tee!.name, "MONOGRAM — Starlight");
      }
      if (slug === "monogram-espresso") {
        assert.equal(tee!.name, "MONOGRAM — Espresso");
      }
      assert.equal(isStorefrontDiscoveryHiddenSlug(slug), true, slug);
      assert.equal(isStorefrontDiscoverableSlug(slug), false, slug);
      assert.equal(isPurchaseLockedProduct({ slug, category: "tshirts" }), true, slug);
      assert.equal(isSlugAvailableForSale(slug, "tshirts"), false, slug);
    }
    assert.equal(isStorefrontDiscoverableSlug("ignite"), true);
    assert.equal(isPurchaseLockedProduct({ slug: "ignite", category: "tshirts" }), false);
  });

  it("temporarily hides selected accessories from storefront", () => {
    const hidden = [
      "field-notebook",
      "crystal-earth-globe",
      "vintage-world-globe",
      "orbital-horizon-mug",
      "celestial-meridian-mug",
      "terra-contour-mug",
      "cartographer-cap",
      "polar-beanie",
      "bronze-world-map-poster",
      "night-sky-poster",
      "tectonic-plates-poster",
    ] as const;
    for (const slug of hidden) {
      assert.equal(isStorefrontUnlistedSlug(slug), true, slug);
      assert.equal(isSlugAvailableForSale(slug, "accessories"), false, slug);
      assert.equal(
        isPurchaseLockedProduct({ slug, category: "mugs" }),
        true,
        slug,
      );
    }
    assert.equal(isStorefrontUnlistedSlug("blue-ocean-globe"), false);
    assert.equal(isStorefrontUnlistedSlug("different-by-default"), false);
  });

  it("locks hoodies and accessory merch as Coming Soon lookbook", () => {
    assert.equal(isRetiredProductSlug("hoodie-every-point-has-a-story"), true);
    assert.equal(isLookbookProduct({ slug: "future-lookbook-hoodie", category: "hoodies" }), true);
    assert.equal(isLookbookProduct({ slug: "crystal-earth-globe", category: "accessories" }), true);
    assert.equal(isLookbookProduct({ slug: "orbital-horizon-mug", category: "mugs" }), true);
    assert.equal(isLookbookProduct({ slug: "cartographer-cap", category: "caps" }), true);
    assert.equal(isLookbookProduct({ slug: "field-notebook", category: "accessories" }), true);
    assert.equal(isPurchaseLockedProduct({ slug: "future-lookbook-hoodie", category: "hoodies" }), true);
    assert.equal(isPurchaseLockedProduct({ slug: "crystal-earth-globe", category: "accessories" }), true);
    assert.equal(isPurchaseLockedProduct({ slug: "orbital-horizon-mug", category: "mugs" }), true);
    assert.equal(isSlugAvailableForSale("future-lookbook-hoodie", "hoodies"), false);
    assert.equal(isSlugAvailableForSale("crystal-earth-globe", "accessories"), false);
    assert.equal(isSlugAvailableForSale("orbital-horizon-mug", "accessories"), false);
    assert.equal(isSlugAvailableForSale("cartographer-cap", "caps"), false);
  });

  it("keeps GTA VI listed but unclaimable until explicitly activated", () => {
    assert.equal(isComingSoonRewardSlug("gta-vi"), true);
    assert.equal(isComingSoonRewardSlug("ps5"), false);
    assert.equal(isLookbookProduct({ slug: "gta-vi", category: "prizes", comingSoon: true }), false);
    assert.equal(
      isPurchaseLockedProduct({ slug: "gta-vi", category: "prizes", comingSoon: true }),
      true,
    );
    assert.equal(isSlugAvailableForSale("gta-vi", "prizes"), false);
    assert.equal(isPurchaseLockedProduct({ slug: "ps5", category: "prizes" }), false);
    assert.equal(isPurchaseLockedProduct({ slug: "iphone-duo", category: "prizes" }), false);
    assert.equal(isSlugAvailableForSale("ps5", "prizes"), true);
    assert.equal(isSlugAvailableForSale("iphone-duo", "prizes"), true);
    assert.equal(GTA_VI_REWARD_CREDITS, 3_000);
    assert.equal(
      comingSoonRewardPurchaseMessage("gta-vi"),
      "This reward is coming soon and cannot be claimed yet.",
    );
    assert.equal(comingSoonRewardPurchaseMessage("ps5"), null);
    assert.equal(
      isCatalogueRewardPurchasable({
        slug: "gta-vi",
        active: true,
        fulfillment_type: "digital",
      }),
      false,
    );
    assert.equal(
      isCatalogueRewardPurchasable({
        slug: "ps5",
        active: true,
        fulfillment_type: "digital",
      }),
      true,
    );
    assert.equal(
      isCatalogueRewardPurchasable({
        slug: "iphone-duo",
        active: true,
        fulfillment_type: "digital",
      }),
      true,
    );
  });
});