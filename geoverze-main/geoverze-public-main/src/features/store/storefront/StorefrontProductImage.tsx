import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { useProductHoverMagnifier } from "./useProductHoverMagnifier";

type StorefrontProductImageProps = {
  src: string;
  alt: string;
  className?: string;
  /** High-priority LCP image — skip lazy loading. */
  priority?: boolean;
  comingSoon?: boolean;
  /** Default cover — use contain for full sticker sheets. */
  fit?: "cover" | "contain";
  /** Wrapper tone behind letterboxed photos. */
  surfaceClassName?: string;
  /** Desktop hover zoom lens on the hero product image. */
  hoverMagnifier?: boolean;
};

/**
 * Product photo with a first-paint placeholder, preload, and a single retry.
 * Empty `src` never renders a broken `<img>` (the previous first-visit blank).
 */
export function StorefrontProductImage({
  src,
  alt,
  className,
  priority = false,
  comingSoon = false,
  fit = "cover",
  surfaceClassName,
  hoverMagnifier = false,
}: StorefrontProductImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    src ? "loading" : "idle",
  );
  const [shownSrc, setShownSrc] = useState(src);
  const [retryKey, setRetryKey] = useState(0);

  const { magnifierHandlers, magnifierOverlay } = useProductHoverMagnifier({
    enabled: hoverMagnifier && !comingSoon && status === "ready",
    containerRef,
    imageRef,
    src: shownSrc,
    fit,
  });

  useEffect(() => {
    if (!src) {
      setShownSrc("");
      setStatus("idle");
      return;
    }

    setShownSrc(src);
    setStatus("loading");

    let cancelled = false;
    const preload = new Image();
    preload.decoding = "async";
    preload.onload = () => {
      if (!cancelled) setStatus("ready");
    };
    preload.onerror = () => {
      if (!cancelled) setStatus("error");
    };
    preload.src = src;
    if (preload.complete && preload.naturalWidth > 0) {
      setStatus("ready");
    }

    return () => {
      cancelled = true;
      preload.onload = null;
      preload.onerror = null;
    };
  }, [src, retryKey]);

  if (!shownSrc) {
    return (
      <div
        className={cn("bg-[#ececec]", className)}
        role="img"
        aria-label={alt || "Product image unavailable"}
      />
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        className={cn("relative overflow-hidden bg-[#f0f0f0]", surfaceClassName, className)}
        {...magnifierHandlers}
      >
        {status !== "ready" && status !== "error" ? (
          <div className="absolute inset-0 animate-pulse bg-[#e8e8e8]" aria-hidden="true" />
        ) : null}

        <img
          ref={imageRef}
          src={shownSrc}
          alt={alt}
          draggable={false}
          style={
            hoverMagnifier ? { WebkitTouchCallout: "none", WebkitUserSelect: "none" } : undefined
          }
          decoding="async"
          {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
          onLoad={() => setStatus("ready")}
          onError={() => {
            if (retryKey === 0) {
              setRetryKey(1);
              return;
            }
            setStatus("error");
          }}
          className={cn(
            "h-full w-full object-center transition-opacity duration-200",
            fit === "contain" ? "object-contain" : "object-cover",
            comingSoon && "scale-[1.14] blur-[12px]",
            status === "ready" ? "opacity-100" : "opacity-0",
          )}
        />

        {magnifierOverlay}

        {status === "error" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#f0f0f0] px-4 text-center">
            <p className="text-[12px] text-[#555]">Image could not load.</p>
            <button
              type="button"
              onClick={() => {
                setRetryKey((n) => n + 1);
                setStatus("loading");
              }}
              className="text-[12px] font-medium text-black underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
