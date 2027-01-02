/**
 * Shared Gstore overlay insets.
 * CSS: --gstore-overlay-right-offset / --gstore-overlay-bottom-offset
 * = clamp(16px, 3vw, 24px)
 *
 * Used by the product quick-view modal (bottom-right) and the Added to Cart
 * popup (top-right) so both share the same viewport-right spacing.
 */
export const GSTORE_OVERLAY_EDGE_MIN_PX = 16;
export const GSTORE_OVERLAY_EDGE_MAX_PX = 24;
export const GSTORE_OVERLAY_EDGE_VW = 0.03;

export function gstoreOverlayEdgeOffsetPx(viewportSize: number): number {
  return Math.max(
    GSTORE_OVERLAY_EDGE_MIN_PX,
    Math.min(GSTORE_OVERLAY_EDGE_MAX_PX, viewportSize * GSTORE_OVERLAY_EDGE_VW),
  );
}
