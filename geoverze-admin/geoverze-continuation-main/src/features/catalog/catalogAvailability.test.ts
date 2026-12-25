import { describe, expect, it } from "vitest";

import {
  filterLegitimateStoreProductRows,
  isAdminLegitimateStoreProductSlug,
  isRetiredProductSlug,
} from "./catalogAvailability";

describe("admin catalogue availability", () => {
  it("retires obsolete quiz packs and profile frames", () => {
    expect(isRetiredProductSlug("flags-of-the-world-pack")).toBe(true);
    expect(isRetiredProductSlug("frame-bronze-meridian")).toBe(true);
    expect(isAdminLegitimateStoreProductSlug("flags-of-the-world-pack")).toBe(false);
  });

  it("keeps discovery-hidden Monogram colourways in the admin catalogue", () => {
    expect(isAdminLegitimateStoreProductSlug("monogram-espresso")).toBe(true);
    expect(isAdminLegitimateStoreProductSlug("monogram-starlight")).toBe(true);
  });

  it("filters store product rows", () => {
    const rows = filterLegitimateStoreProductRows([
      { slug: "ps5", id: "1" },
      { slug: "frame-obsidian-edge", id: "2" },
      { slug: "orbit-tshirt", id: "3" },
    ]);
    expect(rows.map((r) => r.slug)).toEqual(["ps5", "orbit-tshirt"]);
  });
});