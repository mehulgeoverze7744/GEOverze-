import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isMissingUserStoreWishlistTableError } from "./user-store-wishlist-errors.ts";

describe("user-store-wishlist-errors", () => {
  it("detects PostgREST schema-cache misses", () => {
    assert.equal(
      isMissingUserStoreWishlistTableError({
        code: "PGRST205",
        message: "Could not find the table 'public.user_store_wishlist' in the schema cache",
      }),
      true,
    );
  });

  it("ignores unrelated errors", () => {
    assert.equal(
      isMissingUserStoreWishlistTableError({ code: "42501", message: "permission denied" }),
      false,
    );
  });
});