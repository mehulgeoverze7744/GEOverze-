import type { GstoreCheckoutPaymentLogo } from "./gstoreCheckoutPaymentLogos.ts";

/** Local brand marks — see public/assets/checkout/payment-logos/README.md for sources. */
export type CheckoutPaymentLogoAsset = {
  src: string;
  /** CSS max width inside badge (px). */
  maxWidth: number;
  /** CSS max height inside badge (px). */
  maxHeight: number;
};

export const CHECKOUT_PAYMENT_LOGO_ASSETS: Record<
  GstoreCheckoutPaymentLogo["id"],
  CheckoutPaymentLogoAsset
> = {
  visa: { src: "/assets/checkout/payment-logos/visa.svg", maxWidth: 44, maxHeight: 14 },
  mastercard: { src: "/assets/checkout/payment-logos/mastercard.svg", maxWidth: 32, maxHeight: 20 },
  rupay: { src: "/assets/checkout/payment-logos/rupay.png", maxWidth: 52, maxHeight: 18 },
  upi: { src: "/assets/checkout/payment-logos/upi.svg", maxWidth: 48, maxHeight: 18 },
  gpay: { src: "/assets/checkout/payment-logos/google-pay.svg", maxWidth: 48, maxHeight: 18 },
  phonepe: { src: "/assets/checkout/payment-logos/phonepe.svg", maxWidth: 22, maxHeight: 22 },
  paytm: { src: "/assets/checkout/payment-logos/paytm.svg", maxWidth: 46, maxHeight: 16 },
};