import type { LinkProps } from "@tanstack/react-router";

import { categoryLabel } from "../data/taxonomy.ts";

type MenuTo = NonNullable<LinkProps["to"]>;

export type GstoreMenuLink = {
  label: string;
  to: MenuTo;
  params?: { slug: string };
};

/** Gstore account destinations from the account redesign — no duplicates. */
export const GSTORE_MENU_ACCOUNT_LINKS: readonly GstoreMenuLink[] = [
  { label: "My Profile", to: "/gstore/account/profile" },
  { label: "Orders", to: "/gstore/orders" },
  { label: "Addresses and Payments", to: "/gstore/account/addresses" },
  { label: "Wishlist", to: "/gstore/wishlist" },
  { label: "Rewards", to: "/gstore/rewards" },
];

/** Simplified shopping categories only. */
export const GSTORE_MENU_SHOP_LINKS: readonly GstoreMenuLink[] = [
  { label: categoryLabel("tshirts"), to: "/gstore/category/$slug", params: { slug: "tshirts" } },
  { label: "Hoodies", to: "/gstore/category/$slug", params: { slug: "hoodies" } },
  { label: "Accessories", to: "/gstore/category/$slug", params: { slug: "accessories" } },
  { label: "Collections", to: "/gstore/browse" },
];

export const GSTORE_MENU_HOME = "/" as const;
export const GSTORE_MENU_GGAMING = "/ggaming" as const;
export const GSTORE_MENU_ACCOUNT = "/gstore/account" as const;
export const GSTORE_MENU_LOGIN = "/auth/login" as const;
export const GSTORE_MENU_LOGIN_REDIRECT = "/gstore/account" as const;

/** Destinations that must not appear in the Gstore hamburger menu. */
export const GSTORE_MENU_EXCLUDED_PATHS = [
  "/dashboard",
  "/quiz-history-and-rewards",
  "/bookmarks",
  "/settings",
  "/ggaming",
  "/community",
  "/glibrary",
  "/pricing",
  "/ggaming/credit-history",
  "/gstore/cart",
  "/auth/signup",
] as const;
