import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isRetiredProductSlug,
  isStorefrontDiscoverableSlug,
  TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS,
} from "./catalogAvailability.ts";
import {
  OBSOLETE_LEGACY_DIGITAL_PRODUCT_SLUGS,
  OBSOLETE_PROFILE_FRAME_SLUGS,
} from "./obsoleteCatalogSlugs.ts";

describe("obsolete catalogue slugs", () => {
  it("retires legacy quiz packs and profile frames from discovery", () => {
    assert.equal(isRetiredProductSlug("flags-of-the-world-pack"), true);
    assert.equal(isRetiredProductSlug("frame-bronze-meridian"), true);
    assert.equal(
      OBSOLETE_LEGACY_DIGITAL_PRODUCT_SLUGS.includes("flags-of-the-world-pack"),
      true,
    );
    assert.equal(OBSOLETE_PROFILE_FRAME_SLUGS.includes("frame-bronze-meridian"), true);
  });

  it("does not retire temporarily hidden Monogram colourways", () => {
    for (const slug of TEMPORARILY_DISCOVERY_HIDDEN_PRODUCT_SLUGS) {
      assert.equal(isRetiredProductSlug(slug), false, slug);
      assert.equal(isStorefrontDiscoverableSlug(slug), false, slug);
    }
  });
});