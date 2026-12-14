import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, LogOut } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { mainNav, type NavLink } from "@/config/site";
import { signOut } from "@/lib/supabase/auth-sync";
import { cn } from "@/lib/utils";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";
import { selectCartCount, useCartStore } from "@/stores/cartStore";
import { selectWishlistCount, useStoreStore } from "@/stores/storeStore";

import { GeostoreSearchButton } from "../components/GeostoreSearchButton";
import { useStoreCreditsState } from "../lib/useStoreCredits";
import { ENABLE_TRY_ON_STUDIO } from "../tryon/tryOnFlags";
import { SF_ASSETS } from "./storefront-assets";
import { StorefrontCartSheet } from "./StorefrontCartSheet";
import { SF_SHELL, SF_UI_FONT } from "./storefront-ui";

import "./storefront-drawer.css";

const ICON_BUTTON =
  "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-opacity duration-200 hover:opacity-60 motion-reduce:transition-none";

/** Cart icon button — same plain style as the other nav icon buttons. */
const CART_ICON_BUTTON = ICON_BUTTON;

const BADGE =
  "absolute right-0.5 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold leading-none text-white";

/** Account / bag links — shown first in the Gstore menu drawer. */
const PRIORITY_STORE_LINKS: { label: string; to: NavLink }[] = [
  { label: "Orders", to: "/gstore/orders" },
  { label: "Wishlist", to: "/gstore/wishlist" },
  { label: "Cart", to: "/gstore/cart" },
];

const STORE_LINKS: { label: string; to: NavLink }[] = [
  { label: "Rewards", to: "/gstore/rewards" },
];

const ACCOUNT_LINKS: { label: string; to: NavLink }[] = [
  { label: "Profile Dashboard", to: "/dashboard" },
  { label: "Quiz History & Rewards", to: "/quiz-history-and-rewards" },
  { label: "Bookmarks", to: "/bookmarks" },
  { label: "Settings/Support", to: "/settings" },
];

/** Drawer fonts are explicit because the sheet renders in a portal, outside the storefront scope. */
const DRAWER_FONT = "[font-family:Montserrat,ui-sans-serif,system-ui,sans-serif]";
const DRAWER_LINK = "sf-glass-drawer__link";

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
};

/**
 * Minimal storefront navigation: transparent over the hero, a light blurred bar
 * once the page scrolls. Cart, wishlist, search and account all stay wired to
 * the existing store state; the menu carries the rest of the store and site.
 */
export function StorefrontNav({ variant = "overlay" }: StorefrontNavProps) {
  const solid = variant === "solid";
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
  const { balance, authReady } = useStoreCreditsState();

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

  const closeMenu = () => setMenuOpen(false);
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
          className="shrink-0 justify-self-start rounded-sm md:justify-self-center"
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
            {signedIn ? (
              <Link
                to="/dashboard"
                aria-label="Your account"
                className={cn(ICON_BUTTON, "hidden sm:inline-flex")}
              >
                <Icon asset={SF_ASSETS.iconAccount} />
              </Link>
            ) : (
              <Link
                to="/auth/login"
                search={{ redirect: undefined }}
                aria-label="Sign in"
                className={cn(ICON_BUTTON, "hidden sm:inline-flex")}
              >
                <Icon asset={SF_ASSETS.iconAccount} />
              </Link>
            )}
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

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="right"
          overlayClassName="sf-glass-drawer-overlay overlay-scrim bg-[rgb(23_35_53/0.28)] backdrop-blur-[16px] backdrop-saturate-150"
          className={cn(
            "sf-glass-drawer flex w-full flex-col gap-0 overflow-x-hidden overflow-y-auto bg-white/50 p-0 backdrop-blur-[30px] backdrop-saturate-[160%] sm:max-w-sm",
            DRAWER_FONT,
          )}
        >
          <SheetHeader className="sf-glass-drawer__head px-7 py-5 pr-14 text-left">
            <SheetTitle className="sr-only">Gstore menu</SheetTitle>
            <SheetDescription className="sr-only">Gstore, site and account links</SheetDescription>
            <Link
              to="/"
              onClick={closeMenu}
              aria-label="Back to GVRZE homepage"
              className="inline-flex w-fit max-w-full items-center gap-1.5 self-start rounded-md bg-black px-2.5 py-[0.45rem] text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/35"
              style={{ fontFamily: 'var(--font-cta), "Chakra Petch", sans-serif' }}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              BACK TO GVRZE
            </Link>
          </SheetHeader>

          <div className="flex-1 px-7 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <nav aria-label="Gstore menu" className="flex flex-col">
              {PRIORITY_STORE_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={closeMenu}
                  className={DRAWER_LINK}
                >
                  {item.label}
                  {item.to === "/gstore/cart" && cartCount > 0 ? ` (${cartCount})` : null}
                  {item.to === "/gstore/wishlist" && wishlistCount > 0
                    ? ` (${wishlistCount})`
                    : null}
                </Link>
              ))}
              <Link
                to="/gstore/category/$slug"
                params={{ slug: "tshirts" }}
                onClick={closeMenu}
                className={DRAWER_LINK}
              >
                T-Shirts
              </Link>
              <Link
                to="/gstore/category/$slug"
                params={{ slug: "hoodies" }}
                onClick={closeMenu}
                className={DRAWER_LINK}
              >
                Hoodies
              </Link>
              <Link
                to="/gstore/category/$slug"
                params={{ slug: "accessories" }}
                onClick={closeMenu}
                className={DRAWER_LINK}
              >
                Accessories
              </Link>
              <Link
                to="/gstore/browse"
                onClick={closeMenu}
                className={DRAWER_LINK}
              >
                Collections
              </Link>
              {ENABLE_TRY_ON_STUDIO ? (
                <Link to="/gstore/try-on" onClick={closeMenu} className={DRAWER_LINK}>
                  Try-On Studio
                </Link>
              ) : null}
              {STORE_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={closeMenu}
                  className={DRAWER_LINK}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <p className="sf-glass-drawer__label mt-8 text-[0.68rem] font-semibold uppercase tracking-[0.28em]">
              GVRZE
            </p>
            <nav aria-label="GVRZE site" className="mt-2 flex flex-col">
              {mainNav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={closeMenu}
                  className={DRAWER_LINK}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <p className="sf-glass-drawer__label mt-8 text-[0.68rem] font-semibold uppercase tracking-[0.28em]">
              Account
            </p>
            {signedIn ? (
              <>
                {authReady && balance !== null ? (
                  <Link
                    to="/play/credit-history"
                    onClick={closeMenu}
                    className={cn(DRAWER_LINK, "sf-glass-drawer__credits mt-2")}
                  >
                    <span className="sf-glass-drawer__credits-label">Credits</span>
                    <span className="sf-glass-drawer__credits-value font-semibold">{balance}</span>
                  </Link>
                ) : null}
                <nav aria-label="Account" className="flex flex-col">
                  {ACCOUNT_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={closeMenu}
                      className={DRAWER_LINK}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    void signOut();
                  }}
                  className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-black/20 text-[14px] font-medium text-black transition-colors hover:bg-black hover:text-white"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <div className="mt-3 flex flex-col gap-3">
                <Link
                  to="/auth/login"
                  search={{ redirect: undefined }}
                  onClick={closeMenu}
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-black/20 text-[14px] font-medium text-black transition-colors hover:bg-black hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  to="/auth/signup"
                  onClick={closeMenu}
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#1a1a1a] text-[14px] font-medium text-white transition-colors hover:bg-black"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
