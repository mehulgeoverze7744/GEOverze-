import assert from "node:assert/strict";
import test from "node:test";

import {
  gstoreAbsoluteUrl,
  isLegacyGeostorePathname,
  rewriteLegacyGeostoreLocation,
  rewriteLegacyGeostorePathname,
} from "./gstoreStorefrontPath.ts";

const STOREFRONT_ROUTES = [
  ["", "/gstore"],
  ["/", "/gstore"],
  ["/category/tshirts", "/gstore/category/tshirts"],
  ["/product/ignite", "/gstore/product/ignite"],
  ["/product/bloom", "/gstore/product/bloom"],
  ["/product/monogram", "/gstore/product/monogram"],
  ["/product/earthform", "/gstore/product/earthform"],
  ["/cart", "/gstore/cart"],
  ["/checkout", "/gstore/checkout"],
  ["/order-lookup", "/gstore/order-lookup"],
  ["/orders", "/gstore/orders"],
  ["/order/abc", "/gstore/order/abc"],
  ["/wishlist", "/gstore/wishlist"],
  ["/browse", "/gstore/browse"],
  ["/rewards", "/gstore/rewards"],
  ["/admin", "/gstore/admin"],
  ["/admin/payments", "/gstore/admin/payments"],
] as const;

test("rewrites storefront index and nested paths", () => {
  for (const [suffix, expected] of STOREFRONT_ROUTES) {
    assert.equal(rewriteLegacyGeostorePathname(`/geostore${suffix}`), expected);
  }
});

test("preserves query, hash, and tracking parameters", () => {
  assert.equal(
    rewriteLegacyGeostoreLocation({
      pathname: "/geostore/order-lookup",
      search: "?order_number=GV-1&guest_token=tok",
      hash: "#access",
    }),
    "/gstore/order-lookup?order_number=GV-1&guest_token=tok#access",
  );
  assert.equal(
    rewriteLegacyGeostoreLocation({
      pathname: "/geostore/product/ignite",
      search: "?utm_source=instagram&utm_campaign=launch",
    }),
    "/gstore/product/ignite?utm_source=instagram&utm_campaign=launch",
  );
  assert.equal(
    rewriteLegacyGeostoreLocation({
      pathname: "/geostore/checkout",
      search: "?slug=ignite&Size=M&Colour=black",
    }),
    "/gstore/checkout?slug=ignite&Size=M&Colour=black",
  );
});

test("does not rewrite unrelated paths or create loops", () => {
  assert.equal(rewriteLegacyGeostorePathname("/gstore"), "/gstore");
  assert.equal(rewriteLegacyGeostorePathname("/gstore/product/ignite"), "/gstore/product/ignite");
  assert.equal(rewriteLegacyGeostorePathname("/geolibrary"), "/geolibrary");
  assert.equal(rewriteLegacyGeostorePathname("/assets/geostore/hero.jpg"), "/assets/geostore/hero.jpg");
  assert.equal(isLegacyGeostorePathname("/geostore/cart"), true);
  assert.equal(isLegacyGeostorePathname("/gstore/cart"), false);
  assert.equal(isLegacyGeostorePathname("/geolibrary"), false);
  assert.equal(rewriteLegacyGeostorePathname("/gstore"), rewriteLegacyGeostorePathname("/gstore"));
});

test("canonical storefront URLs use /gstore", () => {
  assert.equal(gstoreAbsoluteUrl("/gstore"), "https://gvrze.com/gstore");
  assert.equal(gstoreAbsoluteUrl("/gstore/"), "https://gvrze.com/gstore");
  assert.equal(gstoreAbsoluteUrl("/gstore/product/ignite"), "https://gvrze.com/gstore/product/ignite");
  assert.equal(gstoreAbsoluteUrl("/gstore/category/tshirts"), "https://gvrze.com/gstore/category/tshirts");
});
