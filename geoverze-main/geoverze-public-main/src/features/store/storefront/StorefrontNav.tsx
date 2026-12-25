import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";
import { selectCartCount, useCartStore } from "@/stores/cartStore";
import { selectWishlistCount, useStoreStore } from "@/stores/storeStore";

import { GeostoreSearchButton } from "../components/GeostoreSearchButton";
import { ENABLE_TRY_ON_STUDIO } from "../tryon/tryOnFlags";
import { SF_ASSETS } from "./storefront-assets";
import { StorefrontCartSheet } from "./StorefrontCartSheet";
import { StorefrontMenuDrawer } from "./StorefrontMenuDrawer";
import { SF_SHELL, SF_UI_FONT } from "./storefront-ui";

import "./storefront-drawer.css";

const ICON_BUTTON =
  "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-opacity duration-200 hover:opacity-60 motion-reduce:transition-none";

/** Cart icon button — same plain style as the other nav icon buttons. */
const CART_ICON_BUTTON = ICON_BUTTON;

const BADGE =
  "absolute right-0.5 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold leading-none text-white";

function Icon({
  asset,
  className,
}: {
  asset: { src: string; width: number; height: number };
  className?: string;
}) {
  return (
    <img
      src={asset.src}
      width={asset.width}
      height={asset.height}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={className}
    />
  );
}

type StorefrontNavProps = {
  /**
   * `overlay` — homepage: fixed over the hero, transparent until scroll.
   * `solid` — inner store pages: in-flow bar so content never sits underneath.
   */
  variant?: "overlay" | "solid";
  /** @deprecated Use ENABLE_TRY_ON_STUDIO. Kept so existing callers type-check. */
  showTryOn?: boolean;
  /** @deprecated GMake / Customization chrome is archived. Ignored. */
  linkSet?: "default" | "gmake";
  /** Account page header from Figma frame 131:19. Other pages keep the default chrome. */
  chrome?: "default" | "account";
};

/**
 * Minimal storefront navigation: transparent over the hero, a light blurred bar
 * once the page scrolls. Cart, wishlist, search and account all stay wired to
 * the existing store state; the menu carries the rest of the store and site.
 */
export function StorefrontNav({ variant = "overlay", chrome = "default" }: StorefrontNavProps) {
  const solid = variant === "solid";
  const accountChrome = chrome === "account";
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const collectionActive =
    pathname.startsWith("/gstore/browse") || pathname.startsWith("/gstore/category");
  const tryOnActive = ENABLE_TRY_ON_STUDIO && pathname.startsWith("/gstore/try-on");
  const cartCount = useCartStore(selectCartCount);
  const setCartDrawerOpen = useCartStore((s) => s.setCartDrawerOpen);
  const wishlistCount = useStoreStore(selectWishlistCount);
  const signedIn = useAuthStore(selectIsSignedIn);

  useEffect(() => {
    if (solid) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 24);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [solid]);

  const navLink = `${SF_UI_FONT} text-[16px] text-black transition-opacity duration-200 hover:opacity-60 motion-reduce:transition-none`;

  return (
    <header
      className={cn(
        "z-40 border-b",
        solid
          ? "relative h-16 border-black/10 bg-white md:h-[72px]"
          : cn(
              "fixed inset-x-0 top-0 transition-[height,background-color,border-color] duration-300 motion-reduce:transition-none",
              scrolled
                ? "h-16 border-black/10 bg-white/90 backdrop-blur-md"
                : "h-[76px] border-transparent bg-transparent md:h-[100px]",
            ),
      )}
    >
      <div
        className={cn(
          SF_SHELL,
          "flex h-full items-center gap-1.5 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-2",
          "max-md:px-6",
        )}
      >
        <nav
          aria-label="Gstore"
          className="hidden min-w-0 items-center gap-[clamp(16px,2.2vw,28px)] md:flex"
        >
          {accountChrome ? (
            <Link to="/gstore" className={navLink}>
              New In
            </Link>
          ) : null}
          <Link
            to="/gstore/browse"
            className={cn(navLink, collectionActive && "font-semibold")}
            aria-current={collectionActive ? "page" : undefined}
          >
            Collections
          </Link>
          {ENABLE_TRY_ON_STUDIO ? (
            <Link
              to="/gstore/try-on"
              className={cn(navLink, tryOnActive && "font-semibold")}
              aria-label="Open Try-On Studio"
              aria-current={tryOnActive ? "page" : undefined}
            >
              Try-On Studio
            </Link>
          ) : null}
        </nav>

        <Link
          to="/gstore"
          aria-label="Gstore home"
          className={cn(
            "relative shrink-0 justify-self-start rounded-sm md:justify-self-center",
            accountChrome && "md:justify-self-center",
          )}
        >
          <img
            src={SF_ASSETS.logo.src}
            width={SF_ASSETS.logo.width}
            height={SF_ASSETS.logo.height}
            alt="GVRZE"
            className={cn(
              "block h-auto max-w-full",
              solid ? "w-[clamp(96px,14vw,168px)]" : "w-[clamp(112px,17.6vw,253px)]",
            )}
          />
          {accountChrome ? (
            <span className="gstore-account-wordmark-accent" aria-hidden="true" />
          ) : null}
        </Link>

        <div className="flex min-w-0 flex-1 items-center md:flex-none md:justify-end">
          <GeostoreSearchButton
            renderTrigger={({ onOpen }) => (
              <button
                type="button"
                onClick={onOpen}
                aria-label="Search Gstore"
                className={ICON_BUTTON}
              >
                <Icon asset={SF_ASSETS.iconSearch} />
              </button>
            )}
          />
          <div className="ml-auto flex min-w-0 items-center md:ml-0">
            <Link
              to="/gstore/wishlist"
              aria-label={wishlistCount > 0 ? `Wishlist, ${wishlistCount} items` : "Wishlist"}
              className={cn(ICON_BUTTON, "hidden sm:inline-flex")}
            >
              <Icon asset={SF_ASSETS.iconWishlist} />
              {wishlistCount > 0 ? (
                <span className={BADGE}>{wishlistCount > 99 ? "99+" : wishlistCount}</span>
              ) : null}
            </Link>
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
              className={CART_ICON_BUTTON}
            >
              <Icon asset={SF_ASSETS.iconCart} />
              {cartCount > 0 ? (
                <span className={BADGE}>{cartCount > 99 ? "99+" : cartCount}</span>
              ) : null}
            </button>
            <Link
              to="/gstore/account"
              aria-label={signedIn ? "Your account" : "Sign in"}
              className={cn(ICON_BUTTON, "hidden sm:inline-flex")}
            >
              <Icon asset={SF_ASSETS.iconAccount} />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              className={cn(ICON_BUTTON, "ml-0.5 w-12 rounded-lg")}
            >
              <span className="inline-flex h-[29px] w-[43px] items-center justify-center rounded-lg bg-white/50 ring-1 ring-black/5">
                <Icon asset={SF_ASSETS.iconMenu} />
              </span>
            </button>
          </div>
        </div>
      </div>

      <StorefrontCartSheet />
      <StorefrontMenuDrawer open={menuOpen} onOpenChange={setMenuOpen} />
    </header>
  );
}
