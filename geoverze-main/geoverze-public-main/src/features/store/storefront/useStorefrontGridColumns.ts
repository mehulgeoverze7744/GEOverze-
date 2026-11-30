import { useEffect, useState } from "react";

import {
  storefrontGridColumnCountForWidth,
  type StorefrontGridColumnCount,
} from "./storefrontGridLayout";

/** Live column count for the category grid (matches CSS breakpoints). */
export function useStorefrontGridColumns(): StorefrontGridColumnCount {
  const [columns, setColumns] = useState<StorefrontGridColumnCount>(() => {
    if (typeof window === "undefined") return 2;
    return storefrontGridColumnCountForWidth(window.innerWidth);
  });

  useEffect(() => {
    const update = () => setColumns(storefrontGridColumnCountForWidth(window.innerWidth));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return columns;
}