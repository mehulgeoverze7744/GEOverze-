import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from "react";

import { cn } from "@/lib/utils";

import { clamp01, objectFitRenderedRect, type ObjectFitMode } from "./objectFitImageBounds";

const ZOOM = 3;
const CARD_WIDTH_DESKTOP = 300;
const CARD_HEIGHT_DESKTOP = 350;
const CARD_WIDTH_MOBILE = 260;
const CARD_HEIGHT_MOBILE = 300;
const TOUCH_HOLD_MS = 280;
const TOUCH_CANCEL_MOVE_PX = 14;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function maxCardDimensions(): { maxW: number; maxH: number } {
  if (typeof window === "undefined") {
    return { maxW: CARD_WIDTH_DESKTOP, maxH: CARD_HEIGHT_DESKTOP };
  }
  const narrow = window.innerWidth < 640;
  return narrow
    ? { maxW: CARD_WIDTH_MOBILE, maxH: CARD_HEIGHT_MOBILE }
    : { maxW: CARD_WIDTH_DESKTOP, maxH: CARD_HEIGHT_DESKTOP };
}

function cardSize(renderedW: number, renderedH: number): { w: number; h: number } {
  const { maxW, maxH } = maxCardDimensions();
  return {
    w: Math.round(Math.min(maxW, renderedW)),
    h: Math.round(Math.min(maxH, renderedH)),
  };
}

function cssUrl(src: string): string {
  return `url("${src.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}")`;
}

function effectiveObjectFit(img: HTMLImageElement, fallback: ObjectFitMode): ObjectFitMode {
  const painted = getComputedStyle(img).objectFit;
  if (painted === "contain") return "contain";
  if (painted === "cover") return "cover";
  return fallback;
}

function resolveZoomSrc(img: HTMLImageElement, fallback: string): string {
  const resolved = img.currentSrc || img.src;
  return resolved || fallback;
}

type UseProductHoverMagnifierOptions = {
  enabled: boolean;
  containerRef: RefObject<HTMLElement | null>;
  imageRef: RefObject<HTMLImageElement | null>;
  src: string;
  fit?: ObjectFitMode;
};

export function useProductHoverMagnifier({
  enabled,
  containerRef,
  imageRef,
  src,
  fit = "cover",
}: UseProductHoverMagnifierOptions) {
  const [hasHover, setHasHover] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [zoomSourceReady, setZoomSourceReady] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const rafId = useRef(0);
  const activeRef = useRef(false);
  const touchMagnifyingRef = useRef(false);
  const pendingRef = useRef({ x: 0, y: 0 });
  const zoomSrcRef = useRef(src);

  const updateCardRef = useRef<(x: number, y: number) => void>(() => {});
  const scheduleUpdateRef = useRef<(x: number, y: number) => void>(() => {});
  const hideCardRef = useRef<() => void>(() => {});

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setHasHover(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    zoomSrcRef.current = src;
    if (!src) {
      setZoomSourceReady(false);
      return;
    }
    let cancelled = false;
    const probe = new Image();
    probe.decoding = "async";
    probe.onload = () => {
      if (!cancelled) setZoomSourceReady(true);
    };
    probe.onerror = () => {
      if (!cancelled) setZoomSourceReady(false);
    };
    probe.src = src;
    if (probe.complete && probe.naturalWidth > 0) {
      setZoomSourceReady(true);
    }
    return () => {
      cancelled = true;
      probe.onload = null;
      probe.onerror = null;
    };
  }, [src]);

  const magnifierEnabled = enabled && zoomSourceReady && Boolean(src);

  const updateCard = useCallback(
    (clientX: number, clientY: number) => {
      const container = containerRef.current;
      const img = imageRef.current;
      const card = cardRef.current;
      const zoomSrc = resolveZoomSrc(img, zoomSrcRef.current);
      if (!container || !img || !card || !zoomSrc) return;
      if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        card.style.opacity = "0";
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();
      if (imgRect.width <= 0 || imgRect.height <= 0) {
        card.style.opacity = "0";
        return;
      }

      const rendered = objectFitRenderedRect(
        imgRect.width,
        imgRect.height,
        img.naturalWidth,
        img.naturalHeight,
        effectiveObjectFit(img, fit),
      );

      const paintedLeft = imgRect.left + rendered.x;
      const paintedTop = imgRect.top + rendered.y;
      const paintedW = rendered.width;
      const paintedH = rendered.height;

      const px = clientX - paintedLeft;
      const py = clientY - paintedTop;
      if (px < 0 || py < 0 || px > paintedW || py > paintedH) {
        card.style.opacity = "0";
        return;
      }

      const relX = clamp01(px / paintedW);
      const relY = clamp01(py / paintedH);

      const imgLeft = paintedLeft - containerRect.left;
      const imgTop = paintedTop - containerRect.top;

      const { w: cardW, h: cardH } = cardSize(paintedW, paintedH);

      const cx = clientX - containerRect.left;
      const cy = clientY - containerRect.top;

      const cardLeft = clamp(cx - cardW / 2, imgLeft, imgLeft + paintedW - cardW);
      const cardTop = clamp(cy - cardH / 2, imgTop, imgTop + paintedH - cardH);

      const zoomedW = paintedW * ZOOM;
      const zoomedH = paintedH * ZOOM;

      let posX = cardW / 2 - relX * zoomedW;
      let posY = cardH / 2 - relY * zoomedH;
      posX = clamp(posX, cardW - zoomedW, 0);
      posY = clamp(posY, cardH - zoomedH, 0);

      card.style.opacity = "1";
      card.style.left = `${cardLeft}px`;
      card.style.top = `${cardTop}px`;
      card.style.width = `${cardW}px`;
      card.style.height = `${cardH}px`;
      card.style.backgroundImage = cssUrl(zoomSrc);
      card.style.backgroundRepeat = "no-repeat";
      card.style.backgroundSize = `${zoomedW}px ${zoomedH}px`;
      card.style.backgroundPosition = `${posX}px ${posY}px`;
    },
    [containerRef, imageRef, fit],
  );

  const scheduleUpdate = useCallback(
    (clientX: number, clientY: number) => {
      pendingRef.current = { x: clientX, y: clientY };
      if (!activeRef.current) return;
      cancelAnimationFrame(rafId.current);
      rafId.current = requestAnimationFrame(() => {
        updateCard(pendingRef.current.x, pendingRef.current.y);
      });
    },
    [updateCard],
  );

  const hideCard = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    card.style.opacity = "0";
    card.style.backgroundImage = "none";
  }, []);

  const endMagnifier = useCallback(() => {
    activeRef.current = false;
    touchMagnifyingRef.current = false;
    cancelAnimationFrame(rafId.current);
    const container = containerRef.current;
    if (container) {
      container.style.touchAction = "";
      container.classList.remove("sfpp-magnifier-touch-active");
    }
    hideCard();
    window.setTimeout(() => {
      if (!activeRef.current) setCardVisible(false);
    }, 160);
  }, [containerRef, hideCard]);

  updateCardRef.current = updateCard;
  scheduleUpdateRef.current = scheduleUpdate;
  hideCardRef.current = hideCard;

  const onMouseEnter = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      if (!magnifierEnabled || !hasHover) return;
      activeRef.current = true;
      setCardVisible(true);
      requestAnimationFrame(() => scheduleUpdate(event.clientX, event.clientY));
    },
    [magnifierEnabled, hasHover, scheduleUpdate],
  );

  const onMouseLeave = useCallback(() => {
    if (!hasHover) return;
    endMagnifier();
  }, [endMagnifier, hasHover]);

  const onMouseMove = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      if (!magnifierEnabled || !hasHover || !activeRef.current) return;
      scheduleUpdate(event.clientX, event.clientY);
    },
    [magnifierEnabled, hasHover, scheduleUpdate],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !magnifierEnabled) return;

    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    let holdX = 0;
    let holdY = 0;

    const clearHold = () => {
      if (holdTimer !== null) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      if (touchMagnifyingRef.current) return;
      holdX = event.clientX;
      holdY = event.clientY;
      clearHold();
      holdTimer = window.setTimeout(() => {
        holdTimer = null;
        touchMagnifyingRef.current = true;
        activeRef.current = true;
        setCardVisible(true);
        el.style.touchAction = "none";
        el.classList.add("sfpp-magnifier-touch-active");
        updateCardRef.current(holdX, holdY);
      }, TOUCH_HOLD_MS);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;

      if (touchMagnifyingRef.current) {
        event.preventDefault();
        scheduleUpdateRef.current(event.clientX, event.clientY);
        return;
      }

      if (holdTimer !== null) {
        const dx = event.clientX - holdX;
        const dy = event.clientY - holdY;
        if (dx * dx + dy * dy > TOUCH_CANCEL_MOVE_PX * TOUCH_CANCEL_MOVE_PX) {
          clearHold();
        } else {
          holdX = event.clientX;
          holdY = event.clientY;
        }
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      clearHold();
      if (touchMagnifyingRef.current) {
        endMagnifier();
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove, { passive: false });
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);

    return () => {
      clearHold();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      el.style.touchAction = "";
      el.classList.remove("sfpp-magnifier-touch-active");
    };
  }, [magnifierEnabled, containerRef, endMagnifier]);

  useEffect(() => {
    if (!magnifierEnabled) {
      endMagnifier();
      setCardVisible(false);
    }
  }, [magnifierEnabled, endMagnifier]);

  useEffect(() => {
    return () => cancelAnimationFrame(rafId.current);
  }, []);

  useEffect(() => {
    hideCard();
  }, [src, hideCard]);

  const magnifierOverlay =
    magnifierEnabled && cardVisible ? (
      <div
        ref={cardRef}
        className={cn(
          "sfpp-inline-magnifier pointer-events-none absolute z-30 overflow-hidden",
          "rounded-[11px] border border-[#e8e8e8] bg-white",
          "shadow-[0_14px_40px_rgba(0,0,0,0.14)]",
          "opacity-0 transition-opacity duration-150 ease-out",
          "will-change-[left,top,opacity,background-position]",
        )}
        aria-hidden="true"
      />
    ) : null;

  return {
    magnifierHandlers:
      magnifierEnabled && hasHover
        ? {
            onMouseEnter,
            onMouseLeave,
            onMouseMove,
          }
        : {},
    magnifierOverlay,
  };
}
