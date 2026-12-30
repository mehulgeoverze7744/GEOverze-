import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useGstoreAddToCartUi } from "@/stores/gstoreAddToCartUi";

import { productImageForSlug } from "../data/productImages";
import { money } from "../lib/format";
import { isTshirtSizeAvailable, tshirtSizeOptionValues } from "../lib/gstoreTshirtAddToCart";
import { getProductPrice } from "../lib/gstoreProductPrices";
import { resolveStoreProduct } from "../lib/resolveStoreProduct";
import { useStoreActions } from "../lib/useStoreActions";

import { SF_UI_FONT } from "./storefront-ui";

export function GstoreSizeSelectModal() {
  const request = useGstoreAddToCartUi((s) => s.sizeModal);
  const close = useGstoreAddToCartUi((s) => s.closeSizeModal);
  const submitting = useGstoreAddToCartUi((s) => s.submitting);
  const setSubmitting = useGstoreAddToCartUi((s) => s.setSubmitting);
  const { addProduct } = useStoreActions();
  const [selected, setSelected] = useState<string>("");
  const [error, setError] = useState<string>("");

  const product = request ? resolveStoreProduct(request.slug) : null;

  useEffect(() => {
    setSelected("");
    setError("");
  }, [request?.slug]);

  useEffect(() => {
    if (request && !product) close();
  }, [request, product, close]);

  if (!request || !product) return null;

  const sizes = tshirtSizeOptionValues(product);
  const image = productImageForSlug(product.slug);
  const priceMinor = getProductPrice(product.slug)?.priceMinor ?? product.price;
  const priceLabel = money(priceMinor);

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
      request.quantity,
      request.hybridPayment,
      { feedback: "popup" },
    );
    if (!added) setSubmitting(false);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "gstore-size-shell gap-0 border-0 bg-transparent p-0 shadow-none duration-0",
          "data-[state=open]:animate-none data-[state=closed]:animate-none",
          "w-[calc(100%-1.25rem)] max-w-[420px]",
          "max-md:top-auto max-md:bottom-0 max-md:left-1/2 max-md:max-h-[min(92dvh,720px)] max-md:translate-x-[-50%] max-md:translate-y-0",
        )}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <div className="gstore-size-modal">
          <DialogTitle className={cn("sr-only", SF_UI_FONT)}>Choose a size</DialogTitle>
          <DialogDescription className="sr-only">
            Select a size for {product.name} before adding it to your cart.
          </DialogDescription>

          <div className="flex items-start gap-3 border-b border-black/10 p-4 sm:p-5">
            {image?.src ? (
              <img
                src={image.src}
                alt=""
                className="h-16 w-16 shrink-0 rounded-[12px] object-cover"
              />
            ) : (
              <div className="h-16 w-16 shrink-0 rounded-[12px] bg-[#ececec]" />
            )}
            <div className="min-w-0 flex-1 pt-0.5">
              <p className={cn("truncate text-[15px] font-semibold text-[#111]", SF_UI_FONT)}>
                {product.name}
              </p>
              <p className="mt-1 text-[13px] text-black/55">{priceLabel}</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-black/55 hover:bg-black/5"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
            <p
              className={cn(
                "text-[12px] font-semibold uppercase tracking-[0.14em] text-black/45",
                SF_UI_FONT,
              )}
            >
              Size
            </p>
            <div className="mt-3 flex flex-nowrap items-center justify-center gap-2 overflow-x-auto">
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
                      "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
                      active
                        ? "bg-black text-white"
                        : "border border-[#d0d0d0] bg-white/90 text-black hover:border-black",
                      !available &&
                        "cursor-not-allowed border-[#e8e8e8] bg-[#f5f5f5] text-[#b0b0b0] line-through hover:border-[#e8e8e8]",
                    )}
                  >
                    {size}
                  </button>
                );
              })}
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
                "mt-5 inline-flex h-12 w-full items-center justify-center rounded-[26px] border border-black/12 bg-[#ffffff] text-[13px] font-semibold uppercase tracking-[0.12em] text-[#000000]",
                "transition-colors duration-200",
                "hover:border-[#16a34a] hover:bg-[#16a34a] hover:text-white",
                "active:border-[#15803d] active:bg-[#15803d] active:text-white",
                "focus-visible:border-[#16a34a] focus-visible:bg-[#16a34a] focus-visible:text-white",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16a34a]/40 focus-visible:ring-offset-2",
                "disabled:pointer-events-none disabled:border-black/8 disabled:bg-[#f3f3f3] disabled:text-black/35",
                SF_UI_FONT,
              )}
            >
              {submitting ? "Adding…" : "Add to Cart"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
