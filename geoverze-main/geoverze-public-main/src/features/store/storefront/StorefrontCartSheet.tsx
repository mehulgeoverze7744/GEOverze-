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

const CART_COLLECTION_ASSET_BASE = "/assets/gstore/cart-collections";

const COLLECTION_BANNERS: readonly {
  id: StoreCategoryId;
  label: string;
  variant: "tees" | "hoodies" | "accessories";
  photo: string;
  title: string;
}[] = [
  {
    id: "tshirts",
    label: "Tees",
    variant: "tees",
    photo: `${CART_COLLECTION_ASSET_BASE}/tees-model.png`,
    title: `${CART_COLLECTION_ASSET_BASE}/tees-title.png`,
  },
  {
    id: "hoodies",
    label: "Hoodies and Sweatshirts",
    variant: "hoodies",
    photo: `${CART_COLLECTION_ASSET_BASE}/hoodies-model.png`,
    title: `${CART_COLLECTION_ASSET_BASE}/hoodies-title.png`,
  },
  {
    id: "accessories",
    label: categoryLabel("accessories"),
    variant: "accessories",
    photo: `${CART_COLLECTION_ASSET_BASE}/accessories-background.png`,
    title: `${CART_COLLECTION_ASSET_BASE}/accessories-title.png`,
  },
];

function cartLineTitle(name: string, options: Record<string, string>): string {
  const size = options.Size ?? options.size;
  return size?.trim() ? `${name} (${size.trim()})` : name;
}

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
    .filter(([key]) => key !== "Size" && key !== "size")
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
  const unitPrice =
    line.unitAmount !== null ? money(line.unitAmount) : line.unitCredits != null ? `${line.unitCredits} credits` : "—";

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
            <p className="truncate text-sm font-medium text-[#111827]">
              {cartLineTitle(display.name, display.options)}
            </p>
            {optionSummary ? (
              <p className="mt-0.5 text-[11px] text-[#6b7280]">{optionSummary}</p>
            ) : null}
            <p className="mt-1 text-sm font-medium text-[#111827]">
              {lineTotal !== null ? money(lineTotal) : unitPrice}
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
      <div className="sf-cart-recs mt-3" tabIndex={0} aria-label="Recommended products">
        {recommended.map((tee) => {
          const imageMeta = productImageForSlug(tee.id);
          const objectPosition = imageMeta?.objectPosition;
          const fit = objectPosition ? "cover" : "contain";
          return (
            <div key={tee.id} className="sf-cart-recs__thumb relative shrink-0">
              <Link
                to="/gstore/product/$slug"
                params={{ slug: tee.id }}
                onClick={onNavigate}
                aria-label={tee.name}
                className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25"
              >
                <img
                  src={tee.image.src}
                  alt=""
                  data-fit={fit}
                  style={objectPosition ? { objectPosition } : undefined}
                />
              </Link>
              <GstoreWishlistBookmark slug={tee.id} productName={tee.name} size="compact" />
            </div>
          );
        })}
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
          const layers = (
            <>
              <img className="sf-cart-collection__photo" src={banner.photo} alt="" />
              <img className="sf-cart-collection__title" src={banner.title} alt="" />
            </>
          );
          const className = cn(
            "sf-cart-collection__banner",
            `sf-cart-collection__banner--${banner.variant}`,
            !soon && "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25",
          );
          if (soon) {
            return (
              <div
                key={banner.id}
                className={className}
                role="group"
                aria-disabled="true"
                aria-label={`${banner.label}, coming soon`}
              >
                {layers}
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
              className={className}
            >
              {layers}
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
    const html = document.documentElement;
    const prevBody = document.body.style.overflow;
    const prevHtml = html.style.overflow;
    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      html.style.overflow = prevHtml;
    };
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className={cn(
          "sf-cart-drawer z-[70] flex h-[100dvh] max-h-[100dvh] w-[min(420px,90vw)] max-w-[min(420px,90vw)] flex-col gap-0 overflow-hidden p-0",
          "sm:max-w-[min(420px,90vw)]",
          "transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-[350ms]",
          SF_UI_FONT,
        )}
        overlayClassName="sf-glass-drawer-overlay sf-cart-drawer-overlay z-[70] overlay-scrim bg-[rgb(23_35_53/0.24)] backdrop-blur-[18px] backdrop-saturate-150"
      >
        <SheetHeader className="sf-cart-drawer__header shrink-0 flex-row items-center justify-between space-y-0 border-b border-[#ececec] px-5 py-3.5 text-left sm:px-6">
          <div className="min-w-0 flex-1">
            <SheetTitle
              className={cn(
                "text-[15px] font-semibold normal-case tracking-normal text-black sm:text-[16px]",
                SF_UI_FONT,
              )}
            >
              Your bag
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

        <div className="sf-cart-drawer__body px-5 py-5 sm:px-6">
          {lines.length === 0 ? (
            <>
              <div className="flex flex-col items-center px-2 pt-4 text-center sm:pt-6">
                <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f4f4] text-[#8a8a8a] sm:mb-5 sm:h-[52px] sm:w-[52px]">
                  <ShoppingBag className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={1.35} aria-hidden />
                </span>
                <p className={cn("text-[15px] font-semibold text-black", SF_UI_FONT)}>
                  Your cart is empty
                </p>
                <p className="mt-2 max-w-[18rem] text-[13px] leading-relaxed text-[#7c7c7c]">
                  Explore the collection and add something worth carrying.
                </p>
                <Link
                  to="/gstore/browse"
                  onClick={close}
                  className={cn(
                    SF_STORE_CTA_BUTTON,
                    "mt-6 h-10 w-full max-w-[18rem] text-[11px] tracking-[0.14em] sm:mt-7",
                  )}
                >
                  BROWSE THE CATALOGUE
                </Link>
              </div>
              <RecommendedProducts excludeSlugs={excludeSlugs} onNavigate={close} />
              <CollectionBanners onNavigate={close} />
            </>
          ) : (
            <ul className="divide-y divide-[#ececec]">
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
        </div>

        {lines.length > 0 ? (
          <div className="sf-cart-drawer__footer shrink-0 border-t border-[#ececec] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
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
              className={cn(SF_STORE_CTA_BUTTON, "mt-4 text-[12px] tracking-[0.12em]")}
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
