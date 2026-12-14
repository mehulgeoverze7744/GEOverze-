import { useEffect, useRef, useState, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

import { useProductHoverMagnifier } from "../storefront/useProductHoverMagnifier";
import type { ObjectFitMode } from "../storefront/objectFitImageBounds";

type HoverMagnifierImageProps = {
  src: string;
  alt: string;
  enabled?: boolean;
  fit?: ObjectFitMode;
  containerClassName?: string;
  imgClassName?: string;
  style?: CSSProperties;
};

/** Hero product photo with desktop hover magnifier (pointer-fine devices only). */
export function HoverMagnifierImage({
  src,
  alt,
  enabled = true,
  fit = "cover",
  containerClassName,
  imgClassName,
  style,
}: HoverMagnifierImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
  }, [src]);

  const { magnifierHandlers, magnifierOverlay } = useProductHoverMagnifier({
    enabled: enabled && ready && Boolean(src),
    containerRef,
    imageRef,
    src,
    fit,
  });

  return (
    <>
      <div
        ref={containerRef}
        className={cn("relative overflow-hidden", containerClassName)}
        {...magnifierHandlers}
      >
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          draggable={false}
          decoding="async"
          onLoad={() => setReady(true)}
          className={imgClassName}
          style={style}
        />
        {magnifierOverlay}
      </div>
    </>
  );
}
