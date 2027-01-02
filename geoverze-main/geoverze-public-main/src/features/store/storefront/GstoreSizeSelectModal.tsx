import { useEffect, useState } from "react";
import { Ruler } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useGstoreAddToCartUi } from "@/stores/gstoreAddToCartUi";

import { money } from "../lib/format";
import {
  gstoreTeeCompareAtMinorForSlug,
  getProductPrice,
} from "../lib/gstoreProductPrices";
import { isTshirtSizeAvailable, tshirtSizeOptionValues } from "../lib/gstoreTshirtAddToCart";
import { resolveStoreProduct } from "../lib/resolveStoreProduct";
import { useStoreActions } from "../lib/useStoreActions";
import { gstoreQuickViewSpecChips } from "./gstoreQuickViewProductMeta";
import { SizeGuideDialog } from "./SizeGuideDialog";
import { storefrontTeeCollectionLine } from "./storefront-product-data";
import { StorefrontLaunchOfferPrice } from "./StorefrontLaunchOfferPrice";
import { SF_UI_FONT } from "./storefront-ui";

const MAX_QUANTITY = 10;

export function GstoreSizeSelectModal() {
  const request = useGstoreAddToCartUi((s) => s.sizeModal);
  const close = useGstoreAddToCartUi((s) => s.closeSizeModal);
  const submitting = useGstoreAddToCartUi((s) => s.submitting);
  const setSubmitting = useGstoreAddToCartUi((s) => s.setSubmitting);
  const { addProduct } = useStoreActions();

  const [selected, setSelected] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string>("");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const product = request ? resolveStoreProduct(request.slug) : null;

  useEffect(() => {
    setSelected("");
    setQuantity(1);
    setError("");
    setSizeGuideOpen(false);
  }, [request?.slug]);

  useEffect(() => {
    if (request && !product) close();
  }, [request, product, close]);

  if (!request || !product) return null;

  const sizes = tshirtSizeOptionValues(product);
  const sellingMinor = getProductPrice(product.slug)?.priceMinor ?? product.price ?? 0;
  const mrpMinor = gstoreTeeCompareAtMinorForSlug(product.slug);
  const specChips = gstoreQuickViewSpecChips(product);
  const collectionLine = storefrontTeeCollectionLine(product.slug);

  function handleAdd() {
    if (!request || !product || submitting) return;
    if (!selected) {
      setError("Please select a size.");
      return;
    }
    if (!isTshirtSizeAvailable(product, selected)) {
      setError("That size is unavailable.");
      return;
    }
    setSubmitting(true);
    const added = addProduct(
      product,
      { ...request.extraOptions, Size: selected },
      quantity,
      request.hybridPayment,
      { feedback: "popup" },
    );
    if (!added) setSubmitting(false);
  }

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && close()}>
        <DialogContent
          showCloseButton={false}
          className={cn(
            "gstore-quick-view-shell gap-0 border-0 bg-transparent p-0 shadow-none duration-0",
            /* Override DialogContent’s default centre placement (left-50% / top-50% / -translate). */
            "left-auto top-auto right-[3.5%] bottom-[4%] translate-x-0 translate-y-0 origin-bottom-right",
            "w-auto max-w-none sm:rounded-[31px]",
            "max-md:left-3 max-md:right-3 max-md:bottom-3 max-md:translate-x-0 max-md:translate-y-0",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=open]:zoom-in-100 data-[state=closed]:zoom-out-100",
            "data-[state=closed]:slide-out-to-bottom-4 data-[state=open]:slide-in-from-bottom-4",
            "max-md:data-[state=closed]:slide-out-to-bottom-8 max-md:data-[state=open]:slide-in-from-bottom-8",
          )}
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <div className="gstore-quick-view-frame">
            <div className="gstore-quick-view-modal">
              <DialogTitle className={cn("sr-only", SF_UI_FONT)}>
                Quick view — {product.name}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Select size and quantity for {product.name} before adding to your cart.
              </DialogDescription>

              <div className="flex items-start justify-between gap-3">
                <p
                  className={cn(
                    "min-w-0 flex-1 truncate pr-2 text-[15px] font-semibold leading-snug text-black sm:text-[16px]",
                    SF_UI_FONT,
                  )}
                >
                  {product.name}
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className={cn(
                    "inline-flex h-[29px] shrink-0 items-center gap-1.5 rounded-lg border border-[#e0e0e0] bg-white px-2.5 text-[12px] font-medium text-black transition-colors hover:border-black/30",
                    SF_UI_FONT,
                  )}
                >
                  <Ruler className="h-3.5 w-3.5 rotate-[8deg]" strokeWidth={2} aria-hidden />
                  Size Guide
                </button>
              </div>

              <div className="mt-2">
                {sellingMinor > 0 ? (
                  <StorefrontLaunchOfferPrice
                    variant="related"
                    sellingMinor={sellingMinor}
                    mrpMinor={mrpMinor}
                    hideLaunchBadge
                  />
                ) : (
                  <p className="text-[14px] font-medium text-black">{money(sellingMinor)}</p>
                )}
              </div>

              {specChips.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {specChips.map((chip) => (
                    <span
                      key={chip}
                      className={cn(
                        "inline-flex max-w-full items-center rounded-full border border-[#e6e6e6] bg-[#f7f7f7] px-2.5 py-1 text-[11px] font-medium text-[#333]",
                        SF_UI_FONT,
                      )}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              ) : null}

              <p
                className={cn(
                  "mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/45",
                  SF_UI_FONT,
                )}
              >
                Size
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sizes.map((size) => {
                  const available = isTshirtSizeAvailable(product, size);
                  const active = selected === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!available}
                      aria-pressed={active}
                      onClick={() => {
                        if (!available) return;
                        setSelected(size);
                        setError("");
                      }}
                      className={cn(
                        "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-[12px] font-semibold",
                        active
                          ? "bg-black text-white"
                          : "border border-[#d0d0d0] bg-white text-black hover:border-black",
                        !available &&
                          "cursor-not-allowed border-[#e8e8e8] bg-[#f5f5f5] text-[#b0b0b0] line-through hover:border-[#e8e8e8]",
                      )}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              <p
                className={cn(
                  "mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/45",
                  SF_UI_FONT,
                )}
              >
                Quantity
              </p>
              <div className="gstore-quick-view-qty mt-2 inline-flex items-center rounded-full border border-[#d8dee6] bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="gstore-quick-view-qty-btn leading-none text-[#555] transition-colors hover:text-black disabled:opacity-35"
                >
                  −
                </button>
                <span className="gstore-quick-view-qty-value text-center font-medium tabular-nums text-black">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= MAX_QUANTITY}
                  onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
                  className="gstore-quick-view-qty-btn leading-none text-[#555] transition-colors hover:text-black disabled:opacity-35"
                >
                  +
                </button>
              </div>

              {error ? (
                <p role="alert" className="mt-3 text-[13px] text-[#c2410c]">
                  {error}
                </p>
              ) : null}

              <button
                type="button"
                disabled={submitting}
                onClick={handleAdd}
                className={cn(
                  "mt-5 inline-flex h-11 w-full items-center justify-center rounded-full bg-black text-[12px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#222]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:ring-offset-2",
                  "disabled:pointer-events-none disabled:bg-[#999]",
                  SF_UI_FONT,
                )}
              >
                {submitting ? "Adding…" : "Add to Cart"}
              </button>

            </div>
          </div>
        </DialogContent>
      </Dialog>

      <SizeGuideDialog
        open={sizeGuideOpen}
        onOpenChange={setSizeGuideOpen}
        sizes={sizes}
        categorySlug="tshirts"
        tshirtCollectionLine={collectionLine}
      />
    </>
  );
}