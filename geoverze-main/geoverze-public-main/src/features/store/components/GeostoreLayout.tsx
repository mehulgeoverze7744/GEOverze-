import { Outlet, useRouterState } from "@tanstack/react-router";

import { isStorefrontRewardSlug } from "../data/storefrontRewards";
import { GeostoreCartButton } from "./GeostoreCartButton";
import { GeostoreSearchButton } from "./GeostoreSearchButton";
import { GeostoreWishlistButton } from "./GeostoreWishlistButton";

export function isFashionStorefront(pathname: string) {
  return (
    pathname === "/geostore" ||
    pathname === "/geostore/" ||
    pathname.startsWith("/geostore/browse") ||
    pathname.startsWith("/geostore/category") ||
    pathname.startsWith("/geostore/product") ||
    pathname.startsWith("/geostore/try-on") ||
    pathname.startsWith("/geostore/order") ||
    pathname.startsWith("/geostore/cart") ||
    pathname.startsWith("/geostore/checkout") ||
    pathname.startsWith("/geostore/wishlist")
  );
}

function isRewardsPage(pathname: string) {
  return pathname === "/geostore/rewards" || pathname.startsWith("/geostore/rewards/");
}

/** Listed prize rewards (iPhone Duo, PS5) — hide the floating action row on their PDPs. */
function isStorefrontPrizeRewardProductPath(pathname: string) {
  const prefix = "/geostore/product/";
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
    </>
  );
}
