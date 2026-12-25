import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  GSTORE_MENU_ACCOUNT,
  GSTORE_MENU_ACCOUNT_LINKS,
  GSTORE_MENU_EXCLUDED_PATHS,
  GSTORE_MENU_HOME,
  GSTORE_MENU_LOGIN,
  GSTORE_MENU_LOGIN_REDIRECT,
  GSTORE_MENU_SHOP_LINKS,
} from "./storefrontMenu.ts";

describe("Gstore menu destinations", () => {
  it("lists the five Gstore account pages", () => {
    assert.deepEqual(
      GSTORE_MENU_ACCOUNT_LINKS.map((item) => item.to),
      [
        "/gstore/account/profile",
        "/gstore/orders",
        "/gstore/account/addresses",
        "/gstore/wishlist",
        "/gstore/rewards",
      ],
    );
  });

  it("keeps only the four shopping categories", () => {
    assert.deepEqual(
      GSTORE_MENU_SHOP_LINKS.map((item) => item.label),
      ["T-shirts", "Hoodies", "Accessories", "Collections"],
    );
    assert.equal(GSTORE_MENU_SHOP_LINKS[0]?.params?.slug, "tshirts");
    assert.equal(GSTORE_MENU_SHOP_LINKS[1]?.params?.slug, "hoodies");
    assert.equal(GSTORE_MENU_SHOP_LINKS[2]?.params?.slug, "accessories");
    assert.equal(GSTORE_MENU_SHOP_LINKS[3]?.to, "/gstore/browse");
  });

  it("does not include GVRZE site or legacy account destinations", () => {
    const destinations = [
      ...GSTORE_MENU_ACCOUNT_LINKS.map((item) => item.to),
      ...GSTORE_MENU_SHOP_LINKS.map((item) => item.to),
      GSTORE_MENU_HOME,
      GSTORE_MENU_ACCOUNT,
      GSTORE_MENU_LOGIN,
    ];
    for (const path of GSTORE_MENU_EXCLUDED_PATHS) {
      assert.equal(destinations.includes(path), false, path);
    }
    assert.equal(destinations.includes("/dashboard"), false);
  });

  it("sends login back to the Gstore account experience", () => {
    assert.equal(GSTORE_MENU_LOGIN, "/auth/login");
    assert.equal(GSTORE_MENU_LOGIN_REDIRECT, "/gstore/account");
    assert.equal(GSTORE_MENU_ACCOUNT, "/gstore/account");
    assert.equal(GSTORE_MENU_HOME, "/");
  });
});
