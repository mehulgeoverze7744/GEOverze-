import { GSTORE_RAZORPAY_ALLOWED_METHODS } from "./gstoreRazorpayCheckoutConfig.ts";

export type GstoreCheckoutPaymentLogoId =
  | "visa"
  | "mastercard"
  | "rupay"
  | "upi"
  | "gpay"
  | "phonepe"
  | "paytm";

export type GstoreCheckoutPaymentLogo = {
  id: GstoreCheckoutPaymentLogoId;
  label: string;
};

const CARD_LOGOS: readonly GstoreCheckoutPaymentLogo[] = [
  { id: "visa", label: "Visa" },
  { id: "mastercard", label: "Mastercard" },
  { id: "rupay", label: "RuPay" },
];

const UPI_LOGOS: readonly GstoreCheckoutPaymentLogo[] = [
  { id: "upi", label: "UPI" },
  { id: "gpay", label: "Google Pay" },
  { id: "phonepe", label: "PhonePe" },
];

const WALLET_LOGOS: readonly GstoreCheckoutPaymentLogo[] = [{ id: "paytm", label: "Paytm" }];

export function gstoreCheckoutPaymentLogos(methods: {
  card?: boolean;
  upi?: boolean;
  wallet?: boolean;
}): GstoreCheckoutPaymentLogo[] {
  const logos: GstoreCheckoutPaymentLogo[] = [];
  const seen = new Set<GstoreCheckoutPaymentLogoId>();
  const add = (rows: readonly GstoreCheckoutPaymentLogo[]) => {
    for (const row of rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      logos.push(row);
    }
  };
  if (methods.card) add(CARD_LOGOS);
  if (methods.upi) add(UPI_LOGOS);
  if (methods.wallet || methods.upi) add(WALLET_LOGOS);
  return logos;
}

export function gstoreCheckoutLogosForGateway(
  gateway: "razorpay" | "cashfree" | "mock" | "credits" | null,
): GstoreCheckoutPaymentLogo[] {
  if (gateway === "credits" || gateway === null) return [];
  if (gateway === "mock") {
    return gstoreCheckoutPaymentLogos({ card: true, upi: true, wallet: true });
  }
  if (gateway === "cashfree") {
    return gstoreCheckoutPaymentLogos({ card: true, upi: true, wallet: false });
  }
  return gstoreCheckoutPaymentLogos(GSTORE_RAZORPAY_ALLOWED_METHODS);
}