/** True when layout width exceeds the visible viewport (horizontal overflow). */
export function hasHorizontalDocumentOverflow(
  scrollWidth: number,
  clientWidth: number,
  tolerancePx = 1,
): boolean {
  if (!Number.isFinite(scrollWidth) || !Number.isFinite(clientWidth)) return false;
  return scrollWidth > clientWidth + tolerancePx;
}

/** Viewport widths exercised in responsive QA (CSS px). */
export const RESPONSIVE_TEST_VIEWPORT_WIDTHS = [
  320, 360, 375, 390, 393, 402, 414, 430, 480, 768, 1024, 1280,
] as const;