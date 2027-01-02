import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";
import { useGstoreAddToCartUi } from "@/stores/gstoreAddToCartUi";

import { GSTORE_FLOATING_CART_ID, GSTORE_NAV_CART_ID } from "../lib/gstoreTshirtAddToCart";

import { SF_UI_FONT } from "./storefront-ui";

const AUTO_DISMISS_MS = 5000;
const POPUP_HEIGHT_FALLBACK = 168;
const GSTORE_GREEN = "#078e00";
const GSTORE_GREEN_BORDER = "#08a800";

function storefrontNavBottom(): number {
  const header = document.getElementById("gvrze-storefront")?.querySelector("header");
  const rect = header?.getBoundingClientRect();
  if (rect && rect.bottom > 0) return rect.bottom;
  return 72;
}

function popupPosition(): { top: number; left: number } {
  const top = Math.max(
    12,
    Math.min(
      storefrontNavBottom() + 12,
      window.innerHeight - POPUP_HEIGHT_FALLBACK - 12,
    ),
  );
  const preferred = Math.max(16, Math.min(24, window.innerWidth * 0.03));
  const popupWidth = Math.min(window.innerWidth - 24, 360);
  const maxLeft = Math.max(8, window.innerWidth - popupWidth - 8);
  return { top, left: Math.min(preferred, maxLeft) };
}

function quantityLabel(quantity: number): string {
  return quantity === 1 ? "1 Item" : `${quantity} Items`;
}

function productLineLabel(name: string, size: string): string {
  const trimmed = size.trim();
  return trimmed ? `${name} (${trimmed})` : name;
}

export function GstoreAddedToCartPopup() {
  const notice = useGstoreAddToCartUi((s) => s.notice);
  const hide = useGstoreAddToCartUi((s) => s.hideAddedNotice);
  const setCartDrawerOpen = useCartStore((s) => s.setCartDrawerOpen);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!notice) {
      setCoords(null);
      return;
    }
    const place = () => setCoords(popupPosition());
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [notice]);

  useEffect(() => {
    if (!notice) return;
    const arm = () => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        if (!hovering.current) hide();
      }, AUTO_DISMISS_MS);
    };
    arm();
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [notice, hide]);

  useEffect(() => {
    if (!notice) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (panelRef.current?.contains(target)) return;
      if (target instanceof Element) {
        if (target.closest(`#${GSTORE_NAV_CART_ID}, #${GSTORE_FLOATING_CART_ID}`)) return;
      }
      hide();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [notice, hide]);

  if (!notice || !coords) return null;

  return (
    <div
      ref={panelRef}
      role="status"
      aria-live="polite"
      onMouseEnter={() => {
        hovering.current = true;
        if (timer.current) window.clearTimeout(timer.current);
      }}
      onMouseLeave={() => {
        hovering.current = false;
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(hide, 1200);
      }}
      onFocusCapture={() => {
        hovering.current = true;
        if (timer.current) window.clearTimeout(timer.current);
      }}
      onBlurCapture={() => {
        hovering.current = false;
      }}
      className="gstore-added-popup gstore-added-popup-card fixed z-[60]"
      style={{
        top: coords.top,
        left: coords.left,
        transformOrigin: "top left",
      }}
    >
      <div className="flex gap-2.5 px-3 pb-2 pt-2.5 sm:gap-3 sm:px-3.5 sm:pb-2.5 sm:pt-3">
        {notice.image ? (
          <img
            src={notice.image}
            alt=""
            className="gstore-added-popup-media h-[4.75rem] w-[3.65rem] shrink-0 rounded-[8px] object-cover sm:h-[5.25rem] sm:w-[4rem]"
          />
        ) : (
          <div className="gstore-added-popup-media h-[4.75rem] w-[3.65rem] shrink-0 rounded-[8px] bg-[#ececec] sm:h-[5.25rem] sm:w-[4rem]" />
        )}

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "flex items-center gap-1.5 text-[12px] font-medium sm:text-[13px]",
              SF_UI_FONT,
            )}
            style={{ color: GSTORE_GREEN }}
          >
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
              strokeWidth={2}
              aria-hidden
            />
            Added to Cart
          </p>

          <div className="mt-1 flex items-start justify-between gap-2">
            <p
              className={cn(
                "min-w-0 truncate text-[13px] font-medium leading-snug text-black sm:text-[14px]",
                SF_UI_FONT,
              )}
            >
              {productLineLabel(notice.name, notice.size)}
            </p>
            <span
              className={cn(
                "shrink-0 text-[12px] font-medium text-black sm:text-[13px]",
                SF_UI_FONT,
              )}
            >
              {quantityLabel(notice.quantity)}
            </span>
          </div>

          <p
            className={cn(
              "mt-0.5 text-[12px] font-medium text-[#7c7c7c] sm:text-[13px]",
              SF_UI_FONT,
            )}
          >
            {notice.priceLabel}
          </p>
        </div>
      </div>

      <div className="mx-3 h-px bg-black/10 sm:mx-3.5" role="presentation" />

      <div className="flex gap-2 px-3 py-2.5 sm:gap-2.5 sm:px-3.5 sm:py-3">
        <button
          type="button"
          onClick={() => {
            hide();
            setCartDrawerOpen(true);
          }}
          className={cn(
            "inline-flex h-8 min-w-0 flex-1 items-center justify-center rounded-full border border-black bg-white px-2.5 text-[10px] font-bold uppercase tracking-[0.06em] text-black transition-colors hover:bg-[#f7f7f7] sm:h-9 sm:text-[11px]",
            SF_UI_FONT,
          )}
        >
          View Cart
        </button>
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
            Payment: undefined,
          }}
          onClick={() => {
            hide();
            setCartDrawerOpen(false);
          }}
          className={cn(
            "inline-flex h-8 min-w-0 flex-1 items-center justify-center rounded-full border px-2.5 text-[10px] font-bold uppercase tracking-[0.06em] text-white transition-colors hover:brightness-105 sm:h-9 sm:text-[11px]",
            SF_UI_FONT,
          )}
          style={{
            backgroundColor: GSTORE_GREEN,
            borderColor: GSTORE_GREEN_BORDER,
          }}
        >
          Checkout
        </Link>
      </div>
    </div>
  );
}