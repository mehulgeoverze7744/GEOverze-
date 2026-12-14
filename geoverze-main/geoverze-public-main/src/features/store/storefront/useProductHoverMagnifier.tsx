import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

import { clamp01 } from "./objectFitImageBounds";

const ZOOM = 2.75;
const LENS_WIDTH = 300;
const LENS_MIN_HEIGHT = 280;
const LENS_MAX_HEIGHT = 480;
const LENS_GAP = 16;
const VIEWPORT_PAD = 8;

type UseProductHoverMagnifierOptions = {
  enabled: boolean;
  containerRef: RefObject<HTMLElement | null>;
  imageRef: RefObject<HTMLImageElement | null>;
  src: string;
};

export function useProductHoverMagnifier({
  enabled,
  containerRef,
  imageRef,
  src,
}: UseProductHoverMagnifierOptions) {
  const [pointerFine, setPointerFine] = useState(false);
  const [lensMounted, setLensMounted] = useState(false);
  const lensRef = useRef<HTMLDivElement>(null);
  const lensImgRef = useRef<HTMLImageElement>(null);
  const rafId = useRef(0);
  const activeRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setPointerFine(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const canMagnify = enabled && pointerFine;

  const updateLens = useCallback(
    (clientX: number, clientY: number) => {
      const container = containerRef.current;
      const img = imageRef.current;
      const lens = lensRef.current;
      const lensImg = lensImgRef.current;
      if (!container || !img || !lens || !lensImg) return;
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) return;

      const containerRect = container.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();
      if (imgRect.width <= 0 || imgRect.height <= 0) return;

      const withinX = clientX >= imgRect.left && clientX <= imgRect.right;
      const withinY = clientY >= imgRect.top && clientY <= imgRect.bottom;
      if (!withinX || !withinY) {
        lens.style.opacity = "0";
        lens.style.visibility = "hidden";
        return;
      }

      const relX = clamp01((clientX - imgRect.left) / imgRect.width);
      const relY = clamp01((clientY - imgRect.top) / imgRect.height);

      const lensHeight = Math.min(
        LENS_MAX_HEIGHT,
        Math.max(LENS_MIN_HEIGHT, Math.round(imgRect.height)),
      );

      let left = containerRect.right + LENS_GAP;
      if (left + LENS_WIDTH > window.innerWidth - VIEWPORT_PAD) {
        left = containerRect.left - LENS_WIDTH - LENS_GAP;
      }
      if (left < VIEWPORT_PAD) {
        left = Math.min(
          window.innerWidth - LENS_WIDTH - VIEWPORT_PAD,
          containerRect.right + LENS_GAP,
        );
      }

      let top = clientY - lensHeight / 2;
      top = Math.max(VIEWPORT_PAD, Math.min(top, window.innerHeight - lensHeight - VIEWPORT_PAD));

      const zoomedW = imgRect.width * ZOOM;
      const zoomedH = imgRect.height * ZOOM;
      const offsetX = relX * zoomedW - LENS_WIDTH / 2;
      const offsetY = relY * zoomedH - lensHeight / 2;

      lens.style.visibility = "visible";
      lens.style.opacity = "1";
      lens.style.top = `${top}px`;
      lens.style.left = `${left}px`;
      lens.style.width = `${LENS_WIDTH}px`;
      lens.style.height = `${lensHeight}px`;

      lensImg.style.width = `${zoomedW}px`;
      lensImg.style.height = `${zoomedH}px`;
      lensImg.style.transform = `translate(${-offsetX}px, ${-offsetY}px)`;
    },
    [containerRef, imageRef],
  );

  const scheduleUpdate = useCallback(
    (clientX: number, clientY: number) => {
      if (!activeRef.current) return;
      cancelAnimationFrame(rafId.current);
      rafId.current = requestAnimationFrame(() => updateLens(clientX, clientY));
    },
    [updateLens],
  );

  const hideLens = useCallback(() => {
    const lens = lensRef.current;
    if (!lens) return;
    lens.style.opacity = "0";
    lens.style.visibility = "hidden";
  }, []);

  const onMouseEnter = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      if (!canMagnify) return;
      activeRef.current = true;
      setLensMounted(true);
      requestAnimationFrame(() => scheduleUpdate(event.clientX, event.clientY));
    },
    [canMagnify, scheduleUpdate],
  );

  const onMouseLeave = useCallback(() => {
    activeRef.current = false;
    cancelAnimationFrame(rafId.current);
    hideLens();
    window.setTimeout(() => {
      if (!activeRef.current) setLensMounted(false);
    }, 160);
  }, [hideLens]);

  const onMouseMove = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      if (!canMagnify || !activeRef.current) return;
      scheduleUpdate(event.clientX, event.clientY);
    },
    [canMagnify, scheduleUpdate],
  );

  useEffect(() => {
    if (!canMagnify) {
      activeRef.current = false;
      hideLens();
    }
  }, [canMagnify, hideLens]);

  useEffect(() => {
    return () => cancelAnimationFrame(rafId.current);
  }, []);

  useEffect(() => {
    hideLens();
  }, [src, hideLens]);

  const lens =
    canMagnify && lensMounted
      ? createPortal(
          <div
            ref={lensRef}
            className={cn(
              "sfpp-hover-magnifier pointer-events-none fixed z-[80] overflow-hidden rounded-[11px]",
              "border border-[#e5e5e5] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.12)]",
              "opacity-0 invisible transition-[opacity,visibility] duration-150 ease-out",
            )}
            aria-hidden="true"
          >
            <img
              ref={lensImgRef}
              src={src}
              alt=""
              draggable={false}
              className="max-w-none origin-top-left will-change-transform"
            />
          </div>,
          document.body,
        )
      : null;

  return {
    magnifierHandlers: canMagnify
      ? {
          onMouseEnter,
          onMouseLeave,
          onMouseMove,
        }
      : {},
    magnifierLens: lens,
  };
}
