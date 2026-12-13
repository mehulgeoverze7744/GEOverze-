import { Link } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import { Coins, Gift, Heart, Package, ShoppingBag } from "lucide-react";

import { PageShell } from "@/components/layout/PageShell";
import { cn } from "@/lib/utils";
import {
  AnimatedSection,
  EmptyState,
  GeoButton,
  PageHeader,
  SectionContainer,
} from "@/components/shared";

// StorefrontNav + storefront.css: activated for the Cart page so it
// renders the same icon bar (Wishlist, Cart, Search, Account) as every
// other Gstore storefront page (Homepage, Category, Product pages).
// storefront.css hides the global site nav and floating action bar
// whenever #gvrze-storefront is in the DOM, so both switch out cleanly.
import "../storefront/storefront.css";
import { StorefrontNav } from "../storefront/StorefrontNav";
import { SF_SHELL, SF_STORE_CTA_BUTTON, SF_UI_FONT } from "../storefront/storefront-ui";
import { useCartStore } from "@/stores/cartStore";
import { useStoreStore } from "@/stores/storeStore";

import { CartLineRow } from "./CartLineRow";
import { OrderCard } from "./OrderCard";
import { WishlistItemCard } from "./WishlistItemCard";
import { StorefrontRewardsCatalog } from "./StorefrontRewardsCatalog";
import { isCartLinePurchaseLocked, isRetiredProductSlug } from "../data/catalogAvailability";
import { type Product } from "../data/products";
import { SEED_ORDERS } from "../data/orders";
import { isProductOwned, useEntitlements } from "../hooks/useEntitlements";
import { useStoreCatalogue } from "../hooks/useStoreCatalogue";
import { money } from "../lib/format";
import { computeTotals, lineCredits, lineMoney } from "../lib/purchase";
import { catalogueProductBySlug } from "../lib/mergeCatalogue";
import { resolveStoreProduct } from "../lib/resolveStoreProduct";
import { useStoreActions } from "../lib/useStoreActions";
import { useStoreCredits, useStoreCreditsState } from "../lib/useStoreCredits";
import { toast } from "sonner";

function crumbs(label: string) {
  return [{ label: "Gstore", to: "/gstore" as const }, { label }];
}

function subscribeStorePersistHydration(onStoreChange: () => void) {
  return useStoreStore.persist.onFinishHydration(onStoreChange);
}

function storePersistHasHydrated() {
  return useStoreStore.persist.hasHydrated();
}

function useStorePersistHydrated() {
  return useSyncExternalStore(subscribeStorePersistHydration, storePersistHasHydrated, () => false);
}

function subscribeCartPersistHydration(onStoreChange: () => void) {
  return useCartStore.persist.onFinishHydration(onStoreChange);
}

function cartPersistHasHydrated() {
  return useCartStore.persist.hasHydrated();
}

function useCartPersistHydrated() {
  return useSyncExternalStore(subscribeCartPersistHydration, cartPersistHasHydrated, () => false);
}

/** Basket + saved for later. */
export function CartScreen() {
  const hydrated = useCartPersistHydrated();
  const lines = useCartStore((s) => s.lines);
  const saved = useCartStore((s) => s.saved);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const { saveCartLineForLater } = useStoreActions();
  const moveToCart = useCartStore((s) => s.moveToCart);
  const removeSaved = useCartStore((s) => s.removeSaved);
  const balance = useStoreCredits();
  const totals = computeTotals(lines, {
    shipping: "standard",
    creditsToApply: 0,
    balance: balance ?? 0,
  });

  return (
    /*
     * #gvrze-storefront activates the storefront.css rules that:
     *  - hide the global site navbar (the dark charcoal one)
     *  - hide the floating Gstore action bar ([aria-label="Gstore actions"])
     *  - inject StorefrontNav which carries the correct Wishlist, Cart,
     *    Search and Account icon buttons matching all other Gstore pages.
     *
     * The cart-content div restores the dark app background so all existing
     * cart UI (CartLineRow, GeoButton, etc.) keep their dark-theme styling.
     */
    <div id="gvrze-storefront">
      {/* ── Storefront nav — same icon buttons as homepage / category pages ── */}
      <StorefrontNav variant="solid" />

      {/* ── Cart content — dark background preserves the existing dark-theme UI ── */}
      <div
        className="min-h-[calc(100dvh-64px)] bg-[#f5f6f8] pb-[var(--space-section-sm)] text-[#111827]"
        id="gvrze-cart-content"
      >
        <PageHeader
          eyebrow="Gstore"
          title="Your cart"
          description="Review your picks before checkout."
          breadcrumb={crumbs("Cart")}
        />
        <SectionContainer size="wide">
          {!hydrated ? (
            <EmptyState icon={ShoppingBag} title="Loading cart…" />
          ) : lines.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-[clamp(48px,12vw,120px)] text-center">
              <span className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#6b7280]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.35} aria-hidden />
              </span>
              <h2 className={`text-lg font-medium tracking-tight text-[#111827] ${SF_UI_FONT}`}>
                Your cart is empty
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#6b7280]">
                Explore the collection and add something worth carrying.
              </p>
              <Link
                to="/gstore/browse"
                className={cn(SF_STORE_CTA_BUTTON, "mt-8 max-w-xs")}
              >
                Browse the catalogue
              </Link>
            </div>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
              <div className="space-y-4">
                {lines.map((line) => (
                  <CartLineRow
                    key={line.id}
                    line={line}
                    onQuantity={setQuantity}
                    onRemove={remove}
                    onSave={saveCartLineForLater}
                  />
                ))}
              </div>
              <AnimatedSection className="h-fit rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-sm">
                <h2 className="text-sm uppercase tracking-[0.2em] text-[#6b7280]">Summary</h2>
                <dl className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between text-[#4b5563]">
                    <dt>Subtotal</dt>
                    <dd className="font-medium text-[#111827]">{money(totals.subtotal)}</dd>
                  </div>
                  {totals.stickerShipping > 0 ? (
                    <div className="flex justify-between text-[#4b5563]">
                      <dt>Sticker shipping</dt>
                      <dd className="font-medium text-[#111827]">{money(totals.stickerShipping)}</dd>
                    </div>
                  ) : null}
                  {totals.shipping - totals.stickerShipping > 0 ? (
                    <div className="flex justify-between text-[#4b5563]">
                      <dt>Express delivery</dt>
                      <dd className="font-medium text-[#111827]">
                        {money(totals.shipping - totals.stickerShipping)}
                      </dd>
                    </div>
                  ) : totals.stickerShipping === 0 ? (
                    <div className="flex justify-between text-[#4b5563]">
                      <dt>Shipping</dt>
                      <dd className="font-medium text-[#111827]">
                        {totals.shipping === 0 ? "Free" : money(totals.shipping)}
                      </dd>
                    </div>
                  ) : null}
                  {totals.creditsDue > 0 ? (
                    <div className="flex justify-between text-[#111827]">
                      <dt>Credits</dt>
                      <dd className="inline-flex items-center gap-1 font-medium">
                        <Coins className="h-3.5 w-3.5" /> {totals.creditsDue}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between border-t border-[#e5e7eb] pt-3 text-base">
                    <dt className="font-medium text-[#111827]">Total</dt>
                    <dd className="font-semibold text-[#111827]">{money(totals.total)}</dd>
                  </div>
                </dl>
                <Link
                  to="/gstore/checkout"
                  search={{
                    buyNow: undefined,
                    slug: undefined,
                    qty: undefined,
                    Size: undefined,
                    Colour: undefined,
                    Design: undefined,
                    CustomDesign: undefined,
                    Instructions: undefined,
                  }}
                  className={cn(SF_STORE_CTA_BUTTON, "mt-6")}
                >
                  Checkout
                </Link>
              </AnimatedSection>
            </div>
          )}

          {saved.length > 0 ? (
            <section className="mt-14">
              <h2 className="text-sm uppercase tracking-[0.2em] text-foreground/50">
                Saved for later
              </h2>
              <div className="mt-5 space-y-4">
                {saved.map((line) => (
                  <CartLineRow
                    key={line.id}
                    line={line}
                    variant="saved"
                    onRemove={removeSaved}
                    onMoveToCart={moveToCart}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </SectionContainer>
      </div>
    </div>
  );
}

/** Placeholder checkout — demo merch flow only; credit rewards bypass this screen. */
export function CheckoutScreen() {
  const lines = useCartStore((s) => s.lines);
  const clear = useCartStore((s) => s.clear);
  const balance = useStoreCredits();
  const totals = computeTotals(lines, {
    shipping: "standard",
    creditsToApply: 0,
    balance: balance ?? 0,
  });

  return (
    <PageShell>
      <PageHeader
        eyebrow="Gstore"
        title="Checkout"
        description="A demonstration flow — no card is charged and no credits leave your balance permanently."
        breadcrumb={crumbs("Checkout")}
      />
      <SectionContainer>
        {lines.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Nothing to check out"
            action={
              <GeoButton asChild variant="solid">
                <Link to="/gstore/browse">Find something first</Link>
              </GeoButton>
            }
          />
        ) : (
          <AnimatedSection className="rounded-2xl border border-bronze/15 bg-charcoal/50 p-8">
            <ul className="space-y-3 text-sm text-foreground/65">
              {lines.map((line) => (
                <li key={line.id} className="flex justify-between">
                  <span>
                    {line.name} × {line.quantity}
                  </span>
                  <span>
                    {line.unitAmount === null ? `${lineCredits(line)} cr` : money(lineMoney(line))}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-center justify-between border-t border-bronze/10 pt-6">
              <p className="text-base text-foreground">
                {money(totals.total)}
                {totals.creditsDue > 0 ? ` + ${totals.creditsDue} credits` : ""}
              </p>
              <GeoButton
                variant="solid"
                onClick={() => {
                  if (lines.some((line) => isCartLinePurchaseLocked(line))) {
                    toast.message("Coming soon", {
                      description: "Locked collections cannot be checked out yet.",
                    });
                    return;
                  }
                  clear();
                  toast.message("Demo checkout complete", {
                    description:
                      "Physical and hybrid items are not connected to production payments yet.",
                  });
                }}
              >
                Place order
              </GeoButton>
            </div>
          </AnimatedSection>
        )}
      </SectionContainer>
    </PageShell>
  );
}

/** Order history (demo seed data — production orders deferred). */
export function OrdersScreen() {
  const orders = SEED_ORDERS;
  return (
    <PageShell>
      <PageHeader
        eyebrow="Gstore"
        title="Your orders"
        description="Every claim and purchase you've made."
        breadcrumb={crumbs("Orders")}
      />
      <SectionContainer size="wide">
        {orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="Your first claim will appear here."
          />
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </SectionContainer>
    </PageShell>
  );
}

/** Credit-only rewards shelf — production-backed purchase flow. */
export function RewardsScreen() {
  const { balance, signedIn, authReady } = useStoreCreditsState();
  const { rewardProducts, loading: catalogueLoading, error: catalogueError } = useStoreCatalogue();

  const balanceDisplay =
    !authReady || balance === null ? "…" : balance.toLocaleString("en-IN");

  return (
    <div id="gvrze-storefront" className="gvrze-storefront-rewards">
      <StorefrontNav variant="solid" />

      <main className="min-h-screen bg-[#f5f5f5]">
        <div className={cn(SF_SHELL, "pb-12 pt-6 md:pb-16 md:pt-10")}>
          <header className="mb-8 md:mb-10">
            <p
              className={cn(
                "text-[11px] font-medium uppercase tracking-[0.22em] text-[#666]",
                SF_UI_FONT,
              )}
            >
              Gstore
            </p>
            <h1
              className="mt-2 text-[26px] font-semibold tracking-tight text-black md:text-[40px]"
              style={{ fontFamily: "var(--sf-font-body)" }}
            >
              Redeem with credits
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#555] md:text-base">
              {signedIn
                ? "Use your GVRZE credits to claim special rewards. Credits are earned through play, quizzes and community activity."
                : "Sign in to view your balance and claim rewards with credits."}
            </p>

            <div
              className={cn(
                "mt-5 inline-flex items-center gap-2.5 rounded-full border border-[#e0e0e0] bg-white px-4 py-2.5 shadow-[0_10px_24px_-16px_rgb(0_0_0_/_0.35)]",
                SF_UI_FONT,
              )}
            >
              <Coins className="h-4 w-4 shrink-0 text-[#8EB8D4]" strokeWidth={1.75} aria-hidden />
              <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#666]">
                Your balance
              </span>
              <span className="text-[15px] font-bold tabular-nums text-black md:text-base">
                {signedIn ? balanceDisplay : "—"}
              </span>
            </div>
          </header>

          {catalogueError ? (
            <p className="mb-6 text-sm text-[#666]">{catalogueError}</p>
          ) : null}

          {catalogueLoading && rewardProducts.length === 0 ? (
            <div className="py-16 text-center">
              <Gift className="mx-auto h-8 w-8 text-[#999]" strokeWidth={1.5} aria-hidden />
              <p className="mt-4 text-sm text-[#666]">Loading rewards…</p>
            </div>
          ) : rewardProducts.length === 0 ? (
            <div className="py-16 text-center">
              <Gift className="mx-auto h-8 w-8 text-[#999]" strokeWidth={1.5} aria-hidden />
              <p className="mt-4 text-sm font-medium text-black">No rewards available</p>
              <p className="mt-1 text-sm text-[#666]">Check back soon for new prizes.</p>
            </div>
          ) : (
            <StorefrontRewardsCatalog presentation="storefront" products={rewardProducts} />
          )}
        </div>
      </main>
    </div>
  );
}

/** Saved items. */
export function WishlistScreen() {
  const { wishlistItems, moveWishlistItemToBag, removeFromWishlist } = useStoreActions();
  const { products: catalogueProducts } = useStoreCatalogue();
  const hydrated = useStorePersistHydrated();
  const rows = wishlistItems
    .map((entry) => {
      const product =
        catalogueProductBySlug(catalogueProducts, entry.slug) ?? resolveStoreProduct(entry.slug);
      if (!product || isRetiredProductSlug(product.slug)) return null;
      return { entry, product };
    })
    .filter((row): row is { entry: (typeof wishlistItems)[number]; product: Product } =>
      Boolean(row),
    );

  /*
   * #gvrze-storefront activates the storefront.css rules that:
   *  - hide the global site navbar (the dark charcoal one with circular icons)
   *  - hide the floating Gstore action bar ([aria-label="Gstore actions"])
   *  - inject StorefrontNav which carries the correct Wishlist, Cart,
   *    Search and Account icon buttons matching all other Gstore pages.
   */
  return (
    <div id="gvrze-storefront">
      {/* ── Storefront nav — same icon buttons as homepage / category pages ── */}
      <StorefrontNav variant="solid" />

      <div className="min-h-[calc(100dvh-64px)] bg-[#f5f6f8] pb-[var(--space-section-sm)] text-[#111827]">
        <PageHeader
          eyebrow="Gstore"
          title="Wishlist"
          description="Products you've saved for later."
          breadcrumb={crumbs("Wishlist")}
        />
        <SectionContainer size="wide">
          {!hydrated ? (
            <EmptyState icon={Heart} title="Loading wishlist…" />
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-[clamp(48px,12vw,120px)] text-center">
              <span className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#6b7280]">
                <Heart className="h-6 w-6" strokeWidth={1.35} aria-hidden />
              </span>
              <h2 className={`text-lg font-medium tracking-tight text-[#111827] ${SF_UI_FONT}`}>
                Wishlist is empty
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#6b7280]">
                Tap the heart on any product to save it here. Wishlist and cart work independently.
              </p>
              <Link to="/gstore/browse" className={cn(SF_STORE_CTA_BUTTON, "mt-8 max-w-xs")}>
                Explore Gstore
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {rows.map(({ entry, product }) => (
                <WishlistItemCard
                  key={entry.id}
                  item={entry}
                  product={product}
                  onMoveToBag={moveWishlistItemToBag}
                  onRemove={removeFromWishlist}
                />
              ))}
            </div>
          )}
        </SectionContainer>
      </div>
    </div>
  );
}
