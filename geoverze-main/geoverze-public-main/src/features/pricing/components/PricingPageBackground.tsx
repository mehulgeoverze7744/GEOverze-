import { useEffect } from "react";

const PLATE_CLASS = "pricing-universe-plate";

/**
 * Applies the pricing geographical plate while mounted. Blending is handled in
 * pricing-page-light.css (masked dual-layer render of pricing-geo-bg.jpg).
 */
export function PricingPageBackground() {
  useEffect(() => {
    const layer = document.querySelector<HTMLElement>(
      "#geoverze-universe-background > div:first-child",
    );
    if (!layer) return;

    const prev = {
      backgroundImage: layer.style.backgroundImage,
      backgroundSize: layer.style.backgroundSize,
      backgroundPosition: layer.style.backgroundPosition,
      backgroundRepeat: layer.style.backgroundRepeat,
      backgroundColor: layer.style.backgroundColor,
      filter: layer.style.filter,
      transform: layer.style.transform,
      willChange: layer.style.willChange,
    };

    layer.classList.add(PLATE_CLASS);
    layer.style.backgroundImage = "";
    layer.style.backgroundSize = "";
    layer.style.backgroundPosition = "";
    layer.style.backgroundRepeat = "";
    layer.style.backgroundColor = "";
    layer.style.filter = "none";
    layer.style.transform = "none";
    layer.style.willChange = "auto";

    return () => {
      layer.classList.remove(PLATE_CLASS);
      layer.style.backgroundImage = prev.backgroundImage;
      layer.style.backgroundSize = prev.backgroundSize;
      layer.style.backgroundPosition = prev.backgroundPosition;
      layer.style.backgroundRepeat = prev.backgroundRepeat;
      layer.style.backgroundColor = prev.backgroundColor;
      layer.style.filter = prev.filter;
      layer.style.transform = prev.transform;
      layer.style.willChange = prev.willChange;
    };
  }, []);

  return null;
}