import assert from "node:assert/strict";
import test from "node:test";

import {
  computeOrderTotalMinor,
  computeShippingBreakdown,
  computeShippingMinor,
  computeTaxMinor,
  extractInclusiveGstMinor,
  GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
  GSTORE_BASICS_MONOGRAM_EARTHFORM_PRICE_MINOR,
  GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR,
  GSTORE_BASICS_TEE_PRICE_MINOR,
  GSTORE_EXPRESS_SHIPPING_MINOR,
  GSTORE_STICKER_STANDARD_SHIPPING_MINOR,
  GSTORE_STICKER_PRICE_MINOR,
  GSTORE_PRIME_BLOOM_PRICE_MINOR,
  GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR,
  GSTORE_PRIME_TEE_PRICE_MINOR,
  GSTORE_GST_RATE,
  GSTORE_STICKER_CREDITS,
  cartHasGstoreStickerSlugs,
  getProductPrice,
  gstoreTeeCompareAtMinorForSlug,
  gstoreTeeLaunchSavingsMinorForSlug,
  gstoreTeeMrpMinorForSlug,
  gstoreTeeSellingPriceMinorForSlug,
  staticPresentationPriceMinor,
  resolveGstoreCreditPrice,
  gstoreDeliveryEstimateLabel,
  GSTORE_BASICS_TEE_CREDITS,
  GSTORE_PRIME_TEE_CREDITS,
} from "./gstoreProductPrices.ts";

const PRIME_SIGNATURE_SLUGS = [
  "golden-arc-tshirt",
  "orbit-tshirt",
  "new-age-tshirt",
  "ignite",
  "eden",
  "pace",
  "eclipse",
  "midnight-black-tshirt",
] as const;

const BASICS_STANDARD_SLUGS = [
  "vanta",
  "flux",
  "vertical",
  "vanta-midnight",
  "vanta-sage",
  "flux-crimson",
  "flux-obsidian",
  "vertical-bordeaux",
  "vertical-pacific-teal",
] as const;

const BASICS_MONOGRAM_EARTHFORM_SLUGS = [
  "monogram",
  "earthform",
  "monogram-starlight",
  "monogram-espresso",
  "earthform-obsidian",
  "earthform-umber",
] as const;

test("PRIME launch selling prices are ₹1,699 (checkout)", () => {
  for (const slug of PRIME_SIGNATURE_SLUGS) {
    const tee = getProductPrice(slug);
    assert.ok(tee, slug);
    assert.equal(tee.priceMinor, GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR);
    assert.equal(gstoreTeeSellingPriceMinorForSlug(slug), GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR);
    assert.equal(gstoreTeeMrpMinorForSlug(slug), GSTORE_PRIME_TEE_PRICE_MINOR);
    assert.equal(gstoreTeeCompareAtMinorForSlug(slug), GSTORE_PRIME_TEE_PRICE_MINOR);
  }
});

test("homepage Best Sellers slugs use canonical Prime launch vs Bloom pricing", () => {
  const bestSellerSlugs = ["eclipse", "golden-arc-tshirt", "orbit-tshirt"] as const;
  for (const slug of bestSellerSlugs) {
    assert.equal(gstoreTeeSellingPriceMinorForSlug(slug), GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR);
    assert.equal(gstoreTeeCompareAtMinorForSlug(slug), GSTORE_PRIME_TEE_PRICE_MINOR);
    assert.equal(resolveGstoreCreditPrice(slug), GSTORE_PRIME_TEE_CREDITS);
  }
  assert.equal(gstoreTeeSellingPriceMinorForSlug("cherry-blossom-tshirt"), GSTORE_PRIME_BLOOM_PRICE_MINOR);
  assert.equal(gstoreTeeCompareAtMinorForSlug("cherry-blossom-tshirt"), null);
  assert.equal(resolveGstoreCreditPrice("cherry-blossom-tshirt"), GSTORE_PRIME_TEE_CREDITS);
});

test("Bloom selling price is ₹2,499 with no launch compare-at", () => {
  const bloom = getProductPrice("cherry-blossom-tshirt");
  assert.ok(bloom);
  assert.equal(bloom.priceMinor, GSTORE_PRIME_BLOOM_PRICE_MINOR);
  assert.equal(gstoreTeeSellingPriceMinorForSlug("cherry-blossom-tshirt"), GSTORE_PRIME_BLOOM_PRICE_MINOR);
  assert.equal(gstoreTeeMrpMinorForSlug("cherry-blossom-tshirt"), GSTORE_PRIME_BLOOM_PRICE_MINOR);
  assert.equal(gstoreTeeCompareAtMinorForSlug("cherry-blossom-tshirt"), null);
});

test("standard BASICS launch selling prices are ₹1,099", () => {
  for (const slug of BASICS_STANDARD_SLUGS) {
    const tee = getProductPrice(slug);
    assert.ok(tee, slug);
    assert.equal(tee.priceMinor, GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR);
    assert.equal(gstoreTeeSellingPriceMinorForSlug(slug), GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR);
    assert.equal(gstoreTeeMrpMinorForSlug(slug), GSTORE_BASICS_TEE_PRICE_MINOR);
    assert.equal(gstoreTeeCompareAtMinorForSlug(slug), GSTORE_BASICS_TEE_PRICE_MINOR);
  }
});

test("launch offer savings match tiered MRP minus selling price", () => {
  assert.equal(gstoreTeeLaunchSavingsMinorForSlug("monogram"), 70_000);
  assert.equal(gstoreTeeLaunchSavingsMinorForSlug("vanta"), 75_000);
  assert.equal(gstoreTeeLaunchSavingsMinorForSlug("eclipse"), 60_000);
  assert.equal(gstoreTeeLaunchSavingsMinorForSlug("cherry-blossom-tshirt"), 0);
});

test("Monogram and Earthform launch selling prices are ₹1,199", () => {
  for (const slug of BASICS_MONOGRAM_EARTHFORM_SLUGS) {
    const tee = getProductPrice(slug);
    assert.ok(tee, slug);
    assert.equal(tee.priceMinor, GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR);
    assert.equal(
      gstoreTeeSellingPriceMinorForSlug(slug),
      GSTORE_BASICS_MONOGRAM_EARTHFORM_LAUNCH_PRICE_MINOR,
    );
    assert.equal(gstoreTeeMrpMinorForSlug(slug), GSTORE_BASICS_MONOGRAM_EARTHFORM_PRICE_MINOR);
    assert.equal(gstoreTeeCompareAtMinorForSlug(slug), GSTORE_BASICS_MONOGRAM_EARTHFORM_PRICE_MINOR);
  }
});

test("GST is not charged on new orders while GST_ENABLED is false", () => {
  const subtotal = GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR;
  const shipping = 0;
  const gst = computeTaxMinor(subtotal, shipping);
  const dormant = extractInclusiveGstMinor(subtotal);
  const expected = Math.round((subtotal * GSTORE_GST_RATE) / (1 + GSTORE_GST_RATE));
  assert.equal(gst, 0);
  assert.equal(dormant, expected);
  assert.equal(computeOrderTotalMinor(subtotal, shipping), subtotal);
});

test("Gstore shipping: tee-only standard free, express ₹150, digital none", () => {
  assert.equal(computeShippingMinor("standard", GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR, true), 0);
  assert.equal(
    computeShippingMinor("express", GSTORE_BASICS_TEE_LAUNCH_PRICE_MINOR, true),
    GSTORE_EXPRESS_SHIPPING_MINOR,
  );
  assert.equal(computeShippingMinor("standard", 0, false), 0);
});

test("sticker-only cart: flat sticker shipping once on standard", () => {
  const breakdown = computeShippingBreakdown("standard", true, true);
  assert.equal(breakdown.stickerShippingMinor, GSTORE_STICKER_STANDARD_SHIPPING_MINOR);
  assert.equal(breakdown.deliverySurchargeMinor, 0);
  assert.equal(breakdown.totalMinor, GSTORE_STICKER_STANDARD_SHIPPING_MINOR);
  assert.equal(
    computeOrderTotalMinor(GSTORE_STICKER_PRICE_MINOR * 2, breakdown.totalMinor),
    GSTORE_STICKER_PRICE_MINOR * 2 + GSTORE_STICKER_STANDARD_SHIPPING_MINOR,
  );
});

test("mixed tee + sticker cart: sticker flat once plus optional express", () => {
  const slugs = ["vanta", "different-by-default"];
  assert.equal(cartHasGstoreStickerSlugs(slugs), true);
  const standard = computeShippingBreakdown("standard", true, true);
  assert.equal(standard.totalMinor, GSTORE_STICKER_STANDARD_SHIPPING_MINOR);
  const express = computeShippingBreakdown("express", true, true);
  assert.equal(
    express.totalMinor,
    GSTORE_STICKER_STANDARD_SHIPPING_MINOR + GSTORE_EXPRESS_SHIPPING_MINOR,
  );
});

test("tee-only cart never receives sticker shipping", () => {
  assert.equal(cartHasGstoreStickerSlugs(["eclipse", "vanta"]), false);
  assert.equal(computeShippingMinor("standard", GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR, true, false), 0);
});

test("sticker collections are ₹150", () => {
  for (const slug of [
    "different-by-default",
    "off-the-map",
    "main-character-energy",
    "the-random-archive",
  ]) {
    const row = getProductPrice(slug);
    assert.ok(row, slug);
    assert.equal(row.priceMinor, 15_000);
    assert.equal(row.creditPrice, GSTORE_STICKER_CREDITS);
  }
});

test("resolveGstoreCreditPrice maps signature tees by collection line", () => {
  for (const slug of [...BASICS_STANDARD_SLUGS, ...BASICS_MONOGRAM_EARTHFORM_SLUGS]) {
    assert.equal(resolveGstoreCreditPrice(slug), GSTORE_BASICS_TEE_CREDITS, slug);
  }
  for (const slug of ["cherry-blossom-tshirt", "eclipse", "ignite"] as const) {
    assert.equal(resolveGstoreCreditPrice(slug), GSTORE_PRIME_TEE_CREDITS, slug);
  }
});

test("staticPresentationPriceMinor prefers authoritative catalogue over legacy paise", () => {
  assert.equal(
    staticPresentationPriceMinor("hoodie-every-point-has-a-story", 7_400),
    549_900,
  );
  assert.equal(staticPresentationPriceMinor("eclipse", 229_900), GSTORE_PRIME_TEE_LAUNCH_PRICE_MINOR);
});

test("gstoreDeliveryEstimateLabel is customer-facing copy only", () => {
  assert.equal(gstoreDeliveryEstimateLabel("standard"), "Estimated delivery: 5–7 days");
  assert.equal(gstoreDeliveryEstimateLabel("express"), "Priority delivery within 3–4 days");
});