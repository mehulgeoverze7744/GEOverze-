import { Link } from "@tanstack/react-router";
import { Bookmark, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { CartLine } from "@/stores/cartStore";
import { useCartStore } from "@/stores/cartStore";
import { cn } from "@/lib/utils";

import { productImageForSlug } from "../data/productImages";
import { categoryLabel, isComingSoonCategory, type StoreCategoryId } from "../data/taxonomy";
import { resolveCartLine } from "../lib/cart";
import { money } from "../lib/format";
import { computeTotals } from "../lib/purchase";
import { useStoreCredits } from "../lib/useStoreCredits";
import { useStoreActions } from "../lib/useStoreActions";
import { cartDrawerRecommendedTees } from "./cartDrawerRecommendations";
import { GstoreWishlistBookmark } from "./GstoreWishlistBookmark";
import { SF_ASSETS } from "./storefront-assets";
import { SF_STORE_CTA_BUTTON, SF_UI_FONT } from "./storefront-ui";

const checkoutSearch = {
  buyNow: undefined,
  slug: undefined,
  qty: undefined,
  Size: undefined,
  Colour: undefined,
  Design: undefined,
  CustomDesign: undefined,
  Instructions: undefined,
  Payment: undefined,
} as const;

const COLLECTION_BANNERS: readonly {
  id: StoreCategoryId;
  label: string;
  asset: { src: string; width: number; height: number };
}[] = [
  { id: "tshirts", label: categoryLabel("tshirts"), asset: SF_ASSETS.cartCollectionTees },
  { id: "hoodies", label: "Hoodies", asset: SF_ASSETS.cartCollectionHoodies },
  { id: "accessories", label: "Accessories", asset: SF_ASSETS.cartCollectionAccessories },
];

function CartDrawerLine({
  line,
  onQuantity,
  onRemove,
  onSaveForLater,
}: {
  line: CartLine;
  onQuantity: (lineId: string, quantity: number) => void;
  onRemove: (lineId: string) => void;
  onSaveForLater: (lineId: string) => void;
}) {
  const display = resolveCartLine(line);
  const image = productImageForSlug(display.slug);
  const lineTotal = line.unitAmount !== null ? line.unitAmount * line.quantity : null;
  const optionSummary = Object.entries(display.options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");

  return (
    <div className="flex w-full gap-3">
      <Link
        to="/gstore/product/$slug"
        params={{ slug: display.slug }}
        aria-label={display.name}
        className="h-16 w-16 shrink-0 overflow-hidden rounded-[11px] border border-[#e5e7eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25"
      >
        {image ? (
          <img src={image.src} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="block h-full w-full bg-[#f3f4f6]" />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#111827]">{display.name}</p>
            {optionSummary ? (
              <p className="mt-0.5 text-[11px] text-[#6b7280]">{optionSummary}</p>
            ) : null}
            <p className="mt-1 text-sm font-medium text-[#111827]">
              {lineTotal !== null ? money(lineTotal) : "—"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(line.id)}
            aria-label={`Remove ${display.name} from cart`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#6b7280] transition-colors hover:border-[#d1d5db] hover:text-[#111827]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onQuantity(line.id, line.quantity - 1)}
              aria-label={`Decrease quantity of ${display.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e5e7eb] text-[#6b7280] transition-colors hover:border-[#d1d5db] hover:text-[#111827]"
            >
              <Minus className="h-3 w-3" strokeWidth={2} />
            </button>
            <span
              className="min-w-5 text-center text-xs font-medium text-[#111827]"
              aria-live="polite"
            >
              {line.quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantity(line.id, line.quantity + 1)}
              aria-label={`Increase quantity of ${display.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e5e7eb] text-[#6b7280] transition-colors hover:border-[#d1d5db] hover:text-[#111827]"
            >
              <Plus className="h-3 w-3" strokeWidth={2} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onSaveForLater(line.id)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#6b7280] transition-colors hover:text-[#111827]"
          >
            <Bookmark className="h-3 w-3" strokeWidth={1.75} />
            Save for later
          </button>
        </div>
      </div>
    </div>
  );
}

function RecommendedProducts({
  excludeSlugs,
  onNavigate,
}: {
  excludeSlugs: readonly string[];
  onNavigate: () => void;
}) {
  const recommended = cartDrawerRecommendedTees(excludeSlugs);
  if (recommended.length === 0) return null;

  return (
    <section aria-labelledby="sf-cart-recs-heading" className="mt-8">
      <h2
        id="sf-cart-recs-heading"
        className={cn(SF_UI_FONT, "text-[16px] font-semibold leading-none text-black")}
      >
        Products you may like
      </h2>
      <div className="sf-cart-recs mt-3">
        {recommended.map((tee) => (
          <div key={tee.id} className="sf-cart-recs__thumb relative">
            <Link
              to="/gstore/product/$slug"
              params={{ slug: tee.id }}
              onClick={onNavigate}
              aria-label={tee.name}
              className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25"
            >
              <img src={tee.image.src} alt="" />
            </Link>
            <GstoreWishlistBookmark slug={tee.id} productName={tee.name} size="compact" />
          </div>
        ))}
      </div>
    </section>
  );
}

function CollectionBanners({ onNavigate }: { onNavigate: () => void }) {
  return (
    <section aria-labelledby="sf-cart-collections-heading" className="mt-8 pb-2">
      <h2
        id="sf-cart-collections-heading"
        className={cn(SF_UI_FONT, "text-[16px] font-semibold leading-none text-black")}
      >
        Collections
      </h2>
      <div className="sf-cart-collection mt-3">
        {COLLECTION_BANNERS.map((banner) => {
          const soon = isComingSoonCategory(banner.id);
          const image = (
            <img
              src={banner.asset.src}
              width={banner.asset.width}
              height={banner.asset.height}
              alt=""
            />
          );
          if (soon) {
            return (
              <div
                key={banner.id}
                className="sf-cart-collection__banner"
                role="group"
                aria-disabled="true"
                aria-label={`${banner.label}, coming soon`}
              >
                {image}
              </div>
            );
          }
          return (
            <Link
              key={banner.id}
              to="/gstore/category/$slug"
              params={{ slug: banner.id }}
              onClick={onNavigate}
              aria-label={banner.label}
              className="sf-cart-collection__banner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25"
            >
              {image}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** Right-hand bag panel — opened from the storefront nav cart icon or View cart actions. */
export function StorefrontCartSheet() {
  const open = useCartStore((s) => s.cartDrawerOpen);
  const setOpen = useCartStore((s) => s.setCartDrawerOpen);
  const lines = useCartStore((s) => s.lines);
  const remove = useCartStore((s) => s.remove);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const { saveCartLineForLater } = useStoreActions();
  const balance = useStoreCredits();
  const close = () => setOpen(false);

  function handleRemove(lineId: string) {
    const line = lines.find((l) => l.id === lineId);
    remove(lineId);
    if (line) {
      toast.message(`${resolveCartLine(line).name} removed`, {
        description: "Removed from your cart.",
        duration: 3000,
      });
    }
  }

  const totals = computeTotals(lines, {
    shipping: "standard",
    creditsToApply: 0,
    balance: balance ?? 0,
  });
  const excludeSlugs = lines.map((line) => resolveCartLine(line).slug);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className={cn(
          "sf-cart-drawer flex w-full max-w-full flex-col gap-0 p-0 sm:max-w-[365px]",
          "transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-[350ms]",
          SF_UI_FONT,
        )}
        overlayClassName="sf-glass-drawer-overlay overlay-scrim bg-[rgb(23_35_53/0.28)] backdrop-blur-[16px] backdrop-saturate-150"
      >
        <SheetHeader className="flex-row items-center justify-between space-y-0 border-b border-[#ececec] px-5 py-4 text-left">
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#111827]">
              YOUR BAG
            </SheetTitle>
            <SheetDescription className="sr-only">Cart items and checkout</SheetDescription>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#374151] transition-colors hover:bg-[#f3f4f6]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5">
          {lines.length === 0 ? (
            <div className="flex flex-col items-center px-2 pt-6 text-center">
              <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f9fafb] text-[#6b7280]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.4} aria-hidden />
              </span>
              <p className="text-base font-medium text-[#111827]">Your cart is empty.</p>
              <p className="mt-2 max-w-[240px] text-sm leading-relaxed text-[#6b7280]">
                Explore the collection and add something worth carrying.
              </p>
              <Link
                to="/gstore/browse"
                onClick={close}
                className={cn(
                  SF_STORE_CTA_BUTTON,
                  "mt-8 h-10 max-w-[248px] text-[12px] tracking-[0.16em]",
                )}
              >
                BROWSE THE CATALOGUE
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#e5e7eb]">
              {lines.map((line) => (
                <li key={line.id} className="py-4 first:pt-0">
                  <CartDrawerLine
                    line={line}
                    onQuantity={setQuantity}
                    onRemove={handleRemove}
                    onSaveForLater={saveCartLineForLater}
                  />
                </li>
              ))}
            </ul>
          )}

          <RecommendedProducts excludeSlugs={excludeSlugs} onNavigate={close} />
          <CollectionBanners onNavigate={close} />
        </div>

        {lines.length > 0 ? (
          <div className="shrink-0 border-t border-[#e5e7eb] px-5 py-4">
            <dl className="space-y-2 text-sm">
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
              <div className="flex justify-between border-t border-[#e5e7eb] pt-3 text-base">
                <dt className="font-medium text-[#111827]">Total</dt>
                <dd className="font-semibold text-[#111827]">{money(totals.total)}</dd>
              </div>
            </dl>
            <Link
              to="/gstore/checkout"
              search={checkoutSearch}
              onClick={close}
              className={cn(SF_STORE_CTA_BUTTON, "mt-4")}
            >
              Checkout
            </Link>
            <Link
              to="/gstore/cart"
              onClick={close}
              className="mt-3 block text-center text-xs font-medium text-[#6b7280] underline-offset-2 hover:text-[#111827] hover:underline"
            >
              View full cart
            </Link>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
