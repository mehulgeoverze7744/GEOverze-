/**
 * Safe display helpers for Gstore saved payment methods.
 * Card PAN/CVV never enter this module — only provider token metadata.
 */

export type GstoreSavedCardNetwork =
  | "mastercard"
  | "visa"
  | "rupay"
  | "amex"
  | "unknown";

export type GstoreSavedCard = {
  tokenId: string;
  customerId: string;
  last4: string;
  network: GstoreSavedCardNetwork;
  isDefault: boolean;
};

export type GstoreSavedPaymentCapabilities = {
  provider: "razorpay";
  /** Razorpay only tokenises a card during a paid Checkout order. */
  canAddWithoutCharge: false;
  canListProviderTokens: true;
  canDeleteProviderTokens: true;
  canSetLocalDefault: true;
  addLimitation: string;
};

export const GSTORE_SAVED_PAYMENT_CAPABILITIES: GstoreSavedPaymentCapabilities = {
  provider: "razorpay",
  canAddWithoutCharge: false,
  canListProviderTokens: true,
  canDeleteProviderTokens: true,
  canSetLocalDefault: true,
  addLimitation:
    "Razorpay can only save a card during a paid checkout. Adding a method here would create an order and charge you, so it is not available on this page.",
};

export function maskGstoreCardLast4(last4: string): string {
  const digits = last4.replace(/\D/g, "").slice(-4);
  if (digits.length !== 4) return "";
  return `****${digits}`;
}

export function parseGstoreCardNetwork(network: string | null | undefined): GstoreSavedCardNetwork {
  const value = (network ?? "").trim().toLowerCase().replace(/\s+/g, "");
  if (value.includes("master")) return "mastercard";
  if (value.includes("visa")) return "visa";
  if (value.includes("rupay") || value.includes("ru-pay")) return "rupay";
  if (value.includes("amex") || value.includes("american")) return "amex";
  return "unknown";
}

export function gstoreCardNetworkLabel(network: GstoreSavedCardNetwork): string {
  if (network === "mastercard") return "Mastercard";
  if (network === "visa") return "Visa";
  if (network === "rupay") return "RuPay";
  if (network === "amex") return "American Express";
  return "Card";
}
