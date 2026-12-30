import { Outlet, useRouterState } from "@tanstack/react-router";

import { isStorefrontRewardSlug } from "../data/storefrontRewards";
import { GstoreAddToCartHost } from "../storefront/GstoreAddToCartHost";
import { GeostoreCartButton } from "./GeostoreCartButton";
import { GeostoreSearchButton } from "./GeostoreSearchButton";
import { GeostoreWishlistButton } from "./GeostoreWishlistButton";

export function isFashionStorefront(pathname: string) {
  return (
    pathname === "/gstore" ||
    pathname === "/gstore/" ||
    pathname.startsWith("/gstore/browse") ||
    pathname.startsWith("/gstore/category") ||
    pathname.startsWith("/gstore/product") ||
    pathname.startsWith("/gstore/try-on") ||
    pathname.startsWith("/gstore/order") ||
    pathname.startsWith("/gstore/cart") ||
    pathname.startsWith("/gstore/checkout") ||
    pathname.startsWith("/gstore/wishlist") ||
    pathname.startsWith("/gstore/account")
  );
}

function isRewardsPage(pathname: string) {
  return pathname === "/gstore/rewards" || pathname.startsWith("/gstore/rewards/");
}

/** Listed prize rewards (iPhone Duo, PS5) — hide the floating action row on their PDPs. */
function isStorefrontPrizeRewardProductPath(pathname: string) {
  const prefix = "/gstore/product/";
  if (!pathname.startsWith(prefix)) return false;
  const slug = pathname.slice(prefix.length).split("/")[0] ?? "";
  return isStorefrontRewardSlug(slug);
}

/** Shared Gstore shell — wishlist, cart, and search in one icon row. */
export function GeostoreLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const fashion = isFashionStorefront(pathname);
  const rewards = isRewardsPage(pathname);
  const hideFloatingActions = rewards || isStorefrontPrizeRewardProductPath(pathname);

  return (
    <>
      {hideFloatingActions ? null : (
        <div
          className="fixed z-40 flex flex-nowrap items-center justify-end gap-2 top-[calc(var(--nav-height)+0.35rem)] right-4 sm:right-6 md:right-10"
          aria-label="Gstore actions"
        >
          <GeostoreWishlistButton />
          <GeostoreCartButton />
          <GeostoreSearchButton />
        </div>
      )}
      {fashion ? (
        <Outlet />
      ) : (
        <div id="gvrze-store-flow">
          <Outlet />
        </div>
      )}
      <GstoreAddToCartHost />
    </>
  );
}
