/** Shared success animation for order and subscription confirmation screens. */
export const CONFIRMATION_SUCCESS_GIF_SRC = "/assets/checkout/successful.gif";

type ConfirmationSuccessGifProps = {
  alt: string;
  /** Pixel width/height on the layout box (prevents CLS while the GIF loads). */
  size: number;
  className?: string;
};

export function ConfirmationSuccessGif({ alt, size, className }: ConfirmationSuccessGifProps) {
  return (
    <img
      src={CONFIRMATION_SUCCESS_GIF_SRC}
      alt={alt}
      width={size}
      height={size}
      className={className}
      decoding="async"
      loading="eager"
    />
  );
}