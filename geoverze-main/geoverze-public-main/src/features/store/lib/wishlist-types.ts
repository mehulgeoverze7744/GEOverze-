export type WishlistItem = {
  /** Stable key — product id plus chosen option signature. */
  id: string;
  slug: string;
  options: Record<string, string>;
  quantity: number;
};