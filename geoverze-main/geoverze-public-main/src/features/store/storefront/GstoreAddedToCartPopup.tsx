import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";
import { useGstoreAddToCartUi } from "@/stores/gstoreAddToCartUi";

import { GSTORE_FLOATING_CART_ID, GSTORE_NAV_CART_ID } from "../lib/gstoreTshirtAddToCart";

import { SF_UI_FONT } from "./storefront-ui";

const AUTO_DISMISS_MS = 5000;
const POPUP_HEIGHT_FALLBACK = 210;

function cartAnchorRect(): DOMRect | null {
  const el =
    document.getElementById(GSTORE_NAV_CART_ID) ?? document.getElementById(GSTORE_FLOATING_CART_ID);
  return el?.getBoundingClientRect() ?? null;
}

function popupPosition(): { top: number; right: number } {
  const width = Math.min(window.innerWidth - 24, 392);
  const rect = cartAnchorRect();
  const top = rect
    ? Math.max(8, Math.min(rect.bottom + 10, window.innerHeight - POPUP_HEIGHT_FALLBACK))
    : 72;
  const preferredRight = rect ? Math.max(12, window.innerWidth - rect.right) : 16;
  const maxRight = Math.max(12, window.innerWidth - width - 12);
  return { top, right: Math.min(preferredRight, maxRight) };
}

export function GstoreAddedToCartPopup() {
  const notice = useGstoreAddToCartUi((s) => s.notice);
  const hide = useGstoreAddToCartUi((s) => s.hideAddedNotice);
  const setCartDrawerOpen = useCartStore((s) => s.setCartDrawerOpen);
  const [coords, setCoords] = useState<{ top: number; right: number } | null>(null);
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
      className="gstore-added-popup fixed z-[60] w-[min(calc(100vw-1.5rem),24.5rem)] overflow-hidden rounded-[30px] bg-white/92 shadow-[0px_4px_4px_0px_#00000040,0px_8px_18px_-6px_#18274b1f] backdrop-blur-[20px]"
      style={{
        top: coords.top,
        right: coords.right,
        transformOrigin: "top right",
      }}
    >
      <button
        type="button"
        onClick={hide}
        aria-label="Dismiss"
        className="absolute right-2 top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full text-black/40 hover:bg-black/5"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="flex gap-3 p-3.5 pr-10 sm:p-4 sm:pr-11">
        {notice.image ? (
          <img
            src={notice.image}
            alt=""
            className="h-[72px] w-[72px] shrink-0 rounded-[14px] object-cover"
          />
        ) : (
          <div className="h-[72px] w-[72px] shrink-0 rounded-[14px] bg-[#ececec]" />
        )}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "flex items-center gap-1.5 text-[13px] font-semibold text-[#16a34a]",
              SF_UI_FONT,
            )}
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#16a34a] text-white">
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
            </span>
            Added to Cart
          </p>
          <div className="mt-1 flex items-start justify-between gap-3">
            <p className={cn("min-w-0 truncate text-[14px] font-semibold text-[#111]", SF_UI_FONT)}>
              {notice.name}
            </p>
            <span className="shrink-0 text-[13px] font-semibold text-[#111]">
              {notice.priceLabel}
            </span>
          </div>
          <div className="mt-1.5 flex items-start justify-between gap-3 text-[12px] text-black/55">
            <span>{notice.quantity} Item(s)</span>
            {notice.size ? <span className="shrink-0">Size: {notice.size}</span> : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 px-3.5 pb-3.5 sm:px-4 sm:pb-4">
        <Link
          to="/gstore/cart"
          onClick={() => {
            hide();
            setCartDrawerOpen(false);
          }}
          className={cn(
            "inline-flex h-10 items-center justify-center rounded-full border border-black/12 bg-white text-[12px] font-semibold text-[#111]",
            SF_UI_FONT,
          )}
        >
          View Cart
        </Link>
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
            "inline-flex h-10 items-center justify-center rounded-full bg-[#16a34a] text-[12px] font-semibold text-white hover:bg-[#15803d]",
            SF_UI_FONT,
          )}
        >
          Checkout
        </Link>
      </div>
    </div>
  );
}
