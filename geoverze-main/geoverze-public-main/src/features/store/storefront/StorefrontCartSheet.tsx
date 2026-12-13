import { Link } from "@tanstack/react-router";
import { Bookmark, ShoppingBag, Trash2, X } from "lucide-react";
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
import { resolveCartLine } from "../lib/cart";
import { money } from "../lib/format";
import { computeTotals } from "../lib/purchase";
import { useStoreCredits } from "../lib/useStoreCredits";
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
} as const;

function CartDrawerLine({
  line,
  onRemove,
  onSaveForLater,
}: {
  line: CartLine;
  onRemove: (lineId: string) => void;
  onSaveForLater: (lineId: string) => void;
}) {
  const display = resolveCartLine(line);
  const image = productImageForSlug(display.slug);
  const lineTotal =
    line.unitAmount !== null ? line.unitAmount * line.quantity : null;
  const optionSummary = Object.entries(display.options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");

  return (
    <div className="flex w-full gap-3">
      {image ? (
        <img
          src={image.src}
          alt=""
          className="h-16 w-16 shrink-0 rounded-lg border border-[#e5e7eb] object-cover"
        />
      ) : (
        <span className="h-16 w-16 shrink-0 rounded-lg bg-[#f3f4f6]" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#111827]">{display.name}</p>
            {optionSummary ? (
              <p className="mt-0.5 text-[11px] text-[#6b7280]">{optionSummary}</p>
            ) : null}
            <p className="mt-0.5 text-xs text-[#6b7280]">Qty {line.quantity}</p>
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
        <button
          type="button"
          onClick={() => onSaveForLater(line.id)}
          className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#6b7280] transition-colors hover:text-[#111827]"
        >
          <Bookmark className="h-3 w-3" strokeWidth={1.75} />
          Save for later
        </button>
      </div>
    </div>
  );
}

/** Right-hand bag panel — opened from the storefront nav cart icon or View cart actions. */
export function StorefrontCartSheet() {
  const open = useCartStore((s) => s.cartDrawerOpen);
  const setOpen = useCartStore((s) => s.setCartDrawerOpen);
  const lines = useCartStore((s) => s.lines);
  const remove = useCartStore((s) => s.remove);
  const saveForLater = useCartStore((s) => s.saveForLater);
  const balance = useStoreCredits();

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

  function handleSaveForLater(lineId: string) {
    const line = lines.find((l) => l.id === lineId);
    if (!line) return;
    saveForLater(lineId);
    toast.success("Saved for later", {
      id: "gstore-save-for-later",
      duration: 3000,
      description: resolveCartLine(line).name,
    });
  }

  const totals = computeTotals(lines, {
    shipping: "standard",
    creditsToApply: 0,
    balance: balance ?? 0,
  });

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
          "sf-cart-drawer flex w-full max-w-full flex-col gap-0 p-0",
          "transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-[350ms]",
          SF_UI_FONT,
        )}
        overlayClassName="sf-glass-drawer-overlay overlay-scrim bg-[rgb(23_35_53/0.28)] backdrop-blur-[16px] backdrop-saturate-150"
      >
        <SheetHeader className="flex-row items-center justify-between space-y-0 border-b border-[#e5e7eb] px-5 py-4 text-left">
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-base font-semibold text-[#111827]">Your bag</SheetTitle>
            <SheetDescription className="sr-only">Cart items and checkout</SheetDescription>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#374151] transition-colors hover:bg-[#f3f4f6]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4">
          {lines.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
              <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f9fafb] text-[#6b7280]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.4} aria-hidden />
              </span>
              <p className="text-base font-medium text-[#111827]">Your cart is empty</p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#6b7280]">
                Explore the collection and add something worth carrying.
              </p>
              <Link
                to="/gstore/browse"
                onClick={() => setOpen(false)}
                className={cn(SF_STORE_CTA_BUTTON, "mt-8 max-w-[280px]")}
              >
                Browse the catalogue
              </Link>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[#e5e7eb]">
                {lines.map((line) => (
                  <li key={line.id} className="py-4 first:pt-0">
                    <CartDrawerLine
                      line={line}
                      onRemove={handleRemove}
                      onSaveForLater={handleSaveForLater}
                    />
                  </li>
                ))}
              </ul>

              <div className="mt-auto border-t border-[#e5e7eb] pt-5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6b7280]">
                  Summary
                </h2>
                <dl className="mt-4 space-y-2 text-sm">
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
                  onClick={() => setOpen(false)}
                  className={cn(SF_STORE_CTA_BUTTON, "mt-5")}
                >
                  Checkout
                </Link>
                <Link
                  to="/gstore/cart"
                  onClick={() => setOpen(false)}
                  className="mt-3 block text-center text-xs font-medium text-[#6b7280] underline-offset-2 hover:text-[#111827] hover:underline"
                >
                  View full cart
                </Link>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}