/**
 * GstoreCheckoutScreen — /gstore/checkout
 *
 * Supports both authenticated and guest checkout.
 *
 * Layout (light-theme redesign):
 *   LEFT  — Contact info · Shipping address · Delivery method · Payment
 *   RIGHT — Order summary (sticky on desktop)
 *
 * Payment paths:
 *   1. MOCK MODE  (MOCK_PAYMENTS_ENABLED=true) — simulates success/fail/cancel
 *   2. RAZORPAY   (RAZORPAY_KEY_ID configured) — real one-time payment
 *   3. UNAVAILABLE — neither configured
 *
 * Security (unchanged from original):
 *   - Prices are NEVER trusted from the client.
 *   - Server functions validate all prices against the authoritative catalog.
 *   - verifyGstorePaymentFn / verifyGstoreGuestPaymentFn checks HMAC-SHA256
 *     before marking any order as paid.
 *   - Guest token is stored in localStorage so guests can track their order.
 */

import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  FlaskConical,
  Lock,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";

import { GeostoreSearchButton } from "../components/GeostoreSearchButton";
import { StorefrontNav } from "../storefront/StorefrontNav";
import { SF_ASSETS } from "../storefront/storefront-assets";
import { SF_UI_FONT } from "../storefront/storefront-ui";
import "../storefront/storefront.css";

import "@/features/store/styles/checkout-light.css";

import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore, selectUser } from "@/stores/authStore";
import { useCartStore, selectCartCount } from "@/stores/cartStore";
import { useStoreStore, selectWishlistCount } from "@/stores/storeStore";
import { usePaymentConfig } from "@/features/pricing/hooks/usePaymentConfig";
import { PaymentGatewaySelector } from "@/features/pricing/components/PaymentGatewaySelector";
import { openCashfreeCheckout } from "@/features/pricing/lib/cashfree-client";
import { getCheckoutGatewaysFn } from "@/lib/payments/membershipGatewayCheckout.server";
import type { CustomerGatewayId } from "@/lib/payments/types";
import type { GatewayAvailability } from "@/lib/payments/gatewaySelection";
import { gatewayFailureMessage } from "@/lib/payments/gatewaySelection";

import {
  loadGstoreRazorpayScript,
  openGstoreRazorpayCheckout,
} from "../lib/gstoreRazorpayClient";

import {
  createGstoreOrderFn,
  createGstoreCreditsOrderFn,
  createGstoreGuestOrderFn,
  verifyGstorePaymentFn,
  verifyGstoreGuestPaymentFn,
  confirmMockGstorePaymentFn,
  confirmMockGstoreGuestPaymentFn,
  type GstoreCartItem,
  type GstoreCheckoutDetails,
} from "../lib/gstoreServerFns";
import {
  isValidCheckoutEmail,
  normalizeCheckoutEmail,
  suggestCheckoutEmailTypoFix,
} from "../lib/gstoreCheckoutEmail";
import { persistGuestToken } from "../lib/gstoreGuestOrderAccess";
import {
  formatInrPaise,
  cartHasGstoreStickerSlugs,
  computeShippingBreakdown,
  computeOrderTotalMinor,
  gstoreDeliveryEstimateLabel,
  getProductPrice,
  gstoreLaunchOfferSavingsTotalMinor,
  gstoreTeeCompareAtMinorForSlug,
  type GstoreShippingMethod,
} from "../lib/gstoreProductPrices";
import { StorefrontLaunchOfferPrice } from "../storefront/StorefrontLaunchOfferPrice";
import {
  computeMembershipDiscountMinor,
  membershipDiscountLabel,
} from "../lib/membershipDiscount";
import { useEntitlements } from "@/hooks/useEntitlements";
import { isSlugAvailableForSale } from "../data/catalogAvailability";
import { productImageForSlug } from "../data/productImages";
import { checkoutSizeForProduct } from "../storefront/sizeGuide";
import { gstUiEnabled } from "@/lib/gst/gstEnabled.ts";
import { quoteGvrzeCouponFn } from "@/lib/coupons/quoteCoupon.server";
import { CheckoutPaymentLogos } from "../components/CheckoutPaymentLogos";
import { MockPaymentGateway } from "../components/MockPaymentGateway";
import {
  checkoutFormFromAddress,
  fetchGstoreSavedAddresses,
  type GstoreSavedAddressRecord,
} from "../lib/gstoreAddressApi";
import { gstoreAddressTypeLabel } from "../lib/gstoreAddressForm";
import { gstoreCheckoutLogosForGateway } from "../lib/gstoreCheckoutPaymentLogos";
import {
  GSTORE_PAYMENT_CREDITS,
  GSTORE_PAYMENT_OPTION_KEY,
  assertHomogeneousGstoreCheckout,
  creditsDueForGstoreCreditLines,
  isGstoreCreditsCartLine,
} from "../lib/gstoreDualPricing";
import { resolveGstoreCreditPrice } from "../lib/gstoreProductPrices";
import { useStoreCreditsState } from "../lib/useStoreCredits";
import { refreshProgression } from "@/lib/supabase/auth-sync";
import { useProgressionStore } from "@/stores/progressionStore";
import { INDIA_SHIPPING_ONLY_MESSAGE } from "@/lib/shipping/indiaShipping";

// ── India-specific validation helpers ────────────────────────────────────────

/** Indian PIN code: 6 digits, first digit 1–9 */
function validateIndianPincode(pin: string): string | null {
  if (!/^[1-9][0-9]{5}$/.test(pin.trim())) {
    return "Enter a valid 6-digit Indian PIN code (e.g. 400001)";
  }
  return null;
}

/** Indian mobile: 10 digits, starts 6–9 (after stripping +91 / 0) */
function validateIndianPhone(phone: string): string | null {
  const stripped = phone.replace(/^(\+91|0)/, "").replace(/\s/g, "");
  if (!/^[6-9][0-9]{9}$/.test(stripped)) {
    return "Enter a valid 10-digit Indian mobile number (e.g. 9876543210)";
  }
  return null;
}

// ── Types ─────────────────────────────────────────────────────────────────────

type ShippingMethod = GstoreShippingMethod;

type FormState = {
  customerName:    string;
  customerEmail:   string;
  customerPhone:   string;
  shippingName:    string;
  shippingLine1:   string;
  shippingLine2:   string;
  shippingCity:    string;
  shippingState:   string;
  shippingPincode: string;
  deliveryNotes:   string;
};

const SHIPPING_OPTIONS: Array<{ value: ShippingMethod; label: string; note: string }> = [
  { value: "standard", label: "Standard Delivery — FREE", note: gstoreDeliveryEstimateLabel("standard") },
  { value: "express", label: "Express Delivery — ₹150", note: `${gstoreDeliveryEstimateLabel("express")} · additional shipping charge` },
];

const INDIAN_STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh",
  "Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka",
  "Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram",
  "Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana",
  "Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu",
  "Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry",
];

// ── Light-theme design tokens ─────────────────────────────────────────────────

const CO = {
  /** Page background */
  pageBg:     "bg-[#F3F4F6]",
  /** Card surface */
  cardBg:     "bg-white",
  /** Card border */
  cardBorder: "border border-[#E5E7EB]",
  /** Section heading */
  heading:    "text-[#111827] font-semibold",
  /** Body text */
  body:       "text-[#374151]",
  /** Label */
  label:      "text-[#4B5563] text-sm font-medium",
  /** Secondary / muted */
  muted:      "text-[#6B7280] text-sm",
  /** Divider */
  divider:    "border-[#E5E7EB]",
};

// ── Empty cart state ──────────────────────────────────────────────────────────

function EmptyCartState() {
  return (
    <div id="gvrze-storefront" className={cn("min-h-screen", CO.pageBg)}>
      <StorefrontNav variant="solid" />
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-sm space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F3F4F6]">
            <ShoppingBag className="h-7 w-7 text-[#9CA3AF]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#111827]">Your cart is empty</h2>
            <p className="mt-1 text-[#6B7280]">Add some products to get started.</p>
          </div>
          <Link
            to="/gstore"
            className="inline-flex items-center gap-2 rounded-xl bg-[#111827] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#1F2937]"
          >
            Browse Gstore
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Section card wrapper ──────────────────────────────────────────────────────

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-white border border-[#E5E7EB] rounded-2xl shadow-sm", className)}>
      {children}
    </div>
  );
}

/** Informational only — COD is not offered; online payment paths unchanged. */
function GstoreCodComingSoonNotice() {
  return (
    <Card className="p-6" aria-labelledby="gstore-checkout-payment-options-heading">
      <h2
        id="gstore-checkout-payment-options-heading"
        className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-[#6B7280] mb-4"
      >
        Payment options
      </h2>
      <div
        className="flex gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-4"
        role="note"
        aria-label="Cash on Delivery is coming soon and is not available yet"
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#9CA3AF]"
          aria-hidden
        >
          <Truck className="h-4 w-4" strokeWidth={1.8} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 gap-y-1">
            <span className="text-sm font-medium text-[#6B7280]">Cash on Delivery (COD)</span>
            <span className="inline-flex items-center rounded-full border border-[#D1D5DB] bg-[#F3F4F6] px-2.5 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Coming soon
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
            Cash on Delivery is currently unavailable. We&apos;re working to bring this option to you
            soon.
          </p>
        </div>
      </div>
    </Card>
  );
}

// ── Main checkout screen ──────────────────────────────────────────────────────

export function GstoreCheckoutScreen() {
  const user    = useAuthStore(selectUser);
  const navigate = useNavigate();
  const { gstoreDiscountBps } = useEntitlements();

  const search = useSearch({ from: "/gstore/checkout" });
  const { balance, signedIn } = useStoreCreditsState();

  const cartLines = useCartStore(s => s.lines);
  const clearCart = useCartStore(s => s.clear);
  const setCartQuantity = useCartStore(s => s.setQuantity);
  // Badge counts for the mobile checkout header icons (match StorefrontNav).
  const cartCount     = useCartStore(selectCartCount);
  const wishlistCount = useStoreStore(selectWishlistCount);

  const {
    mockEnabled,
    razorpayEnabled: rzpConfigured,
    defaultGateway,
    gatewayAvailable,
    testMode,
    configLoading,
  } = usePaymentConfig();
  const [gatewayList, setGatewayList] = useState<GatewayAvailability[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<CustomerGatewayId | null>(null);
  const [failedGateway, setFailedGateway] = useState<CustomerGatewayId | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getCheckoutGatewaysFn()
      .then((result) => {
        if (cancelled) return;
        setGatewayList(result.gateways);
        setSelectedGateway((current) => current ?? result.defaultProvider);
      })
      .catch(() => {
        if (!cancelled) setSelectedGateway(defaultGateway);
      });
    return () => {
      cancelled = true;
    };
  }, [defaultGateway]);

  // Guest mode toggle
  const [guestMode, setGuestMode] = useState(!user);

  // Form state
  const [form, setForm] = useState<FormState>({
    customerName:    user?.displayName ?? "",
    customerEmail:   user?.email ?? "",
    customerPhone:   "",
    shippingName:    user?.displayName ?? "",
    shippingLine1:   "",
    shippingLine2:   "",
    shippingCity:    "",
    shippingState:   INDIAN_STATES[18]!,
    shippingPincode: "",
    deliveryNotes:   "",
  });

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [savedAddresses, setSavedAddresses] = useState<GstoreSavedAddressRecord[]>([]);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<string | "new" | null>(null);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("standard");

  useEffect(() => {
    if (!user?.id) {
      setSavedAddresses([]);
      setSelectedSavedAddressId(null);
      return;
    }
    let cancelled = false;
    void fetchGstoreSavedAddresses(user.id)
      .then((rows) => {
        if (cancelled) return;
        setSavedAddresses(rows);
        const preferred = rows.find((row) => row.isDefault) ?? rows[0];
        if (!preferred) return;
        setSelectedSavedAddressId(preferred.id);
        const mapped = checkoutFormFromAddress(preferred);
        setForm((prev) => ({
          ...prev,
          customerName: prev.customerName || preferred.recipientName,
          customerPhone: prev.customerPhone || mapped.customerPhone,
          ...mapped,
        }));
      })
      .catch(() => {
        if (!cancelled) setSavedAddresses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);
  const [buyNowQty, setBuyNowQty] = useState(() => {
    const parsed = parseInt(search.qty ?? "1", 10);
    return Number.isFinite(parsed) ? Math.min(10, Math.max(1, parsed)) : 1;
  });

  // Build cart items from URL params (Buy Now) or cart store
  const isBuyNow = search.buyNow === "1" && !!search.slug;
  const buyNowSize = checkoutSizeForProduct(
    search.slug ? getProductPrice(search.slug)?.category : undefined,
    search.Size,
  );
  const checkoutItems: GstoreCartItem[] = (isBuyNow
    ? [{
        slug:     search.slug!,
        quantity: buyNowQty,
        options:  {
          ...(buyNowSize    ? { Size:   buyNowSize    } : {}),
          ...(search.Colour ? { Colour: search.Colour } : {}),
          ...(search.Design ? { Design: search.Design } : {}),
          ...(search.CustomDesign ? { "Custom Design": search.CustomDesign } : {}),
          ...(search.Instructions ? { Instructions: search.Instructions } : {}),
          ...(search.Payment === GSTORE_PAYMENT_CREDITS
            ? { [GSTORE_PAYMENT_OPTION_KEY]: GSTORE_PAYMENT_CREDITS }
            : {}),
        },
      }]
    : cartLines.map(l => ({
        slug:     l.slug,
        quantity: l.quantity,
        options:  l.options,
      }))
  ).filter((item) => {
    const priced = getProductPrice(item.slug);
    return Boolean(priced && isSlugAvailableForSale(item.slug, priced.category));
  });

  let mixedPaymentError: string | null = null;
  if (!isBuyNow && cartLines.length > 0) {
    try {
      assertHomogeneousGstoreCheckout(cartLines);
    } catch (err) {
      mixedPaymentError = err instanceof Error ? err.message : "Mixed payment methods in cart.";
    }
  }

  const creditsCheckout =
    !mixedPaymentError &&
    (isBuyNow
      ? search.Payment === GSTORE_PAYMENT_CREDITS
      : cartLines.length > 0 && cartLines.every((line) => isGstoreCreditsCartLine(line)));

  const creditsDue = creditsCheckout
    ? isBuyNow
      ? (resolveGstoreCreditPrice(search.slug!) ?? 0) * buyNowQty
      : creditsDueForGstoreCreditLines(cartLines)
    : 0;

  // Price computation (client-side preview only — server recomputes for real)
  const hasPhysical = checkoutItems.some(item => {
    const p = getProductPrice(item.slug);
    return p?.physical ?? true;
  });
  const hasStickers = cartHasGstoreStickerSlugs(checkoutItems.map((item) => item.slug));

  const subtotalMinor = creditsCheckout
    ? 0
    : checkoutItems.reduce((acc, item) => {
        const p = getProductPrice(item.slug);
        return acc + (p ? p.priceMinor * item.quantity : 0);
      }, 0);

  const launchOfferSavingsMinor =
    creditsCheckout ? 0 : gstoreLaunchOfferSavingsTotalMinor(checkoutItems);

  const listSubtotalMinor = creditsCheckout ? 0 : subtotalMinor + launchOfferSavingsMinor;

  // Payable = catalog subtotal + shipping − membership discount. GST is not added.
  const shippingBreakdown = computeShippingBreakdown(shippingMethod, hasPhysical, hasStickers);
  const shippingMinor = shippingBreakdown.totalMinor;
  const membershipDiscountMinor = user
    ? computeMembershipDiscountMinor(subtotalMinor, gstoreDiscountBps)
    : 0;
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponQuote, setCouponQuote] = useState<{
    code: string;
    percent: number;
    discount_minor: number;
    message: string;
  } | null>(null);
  useEffect(() => {
    setCouponQuote(null);
    setCouponError(null);
  }, [subtotalMinor]);

  const couponDiscountMinor = creditsCheckout ? 0 : (couponQuote?.discount_minor ?? 0);
  const discountMinor = Math.min(subtotalMinor, membershipDiscountMinor + couponDiscountMinor);
  const inrDueMinor = creditsCheckout
    ? shippingMinor
    : computeOrderTotalMinor(subtotalMinor, shippingMinor, discountMinor);

  // Status state
  const [status, setStatus]     = useState<"idle" | "creating" | "paying" | "verifying" | "done" | "failed" | "cancelled">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    paymentId: string;
    orderNumber: string;
    guestToken?: string;
  } | null>(null);
  const inflight        = useRef(false);
  const idempotencyKey  = useRef(crypto.randomUUID());

  function changeItemQuantity(item: GstoreCartItem, nextQty: number) {
    const qty = Math.min(10, Math.max(1, nextQty));
    if (isBuyNow) {
      setBuyNowQty(qty);
      return;
    }
    const line = cartLines.find(
      (l) => l.slug === item.slug && JSON.stringify(l.options) === JSON.stringify(item.options),
    );
    if (line) setCartQuantity(line.id, qty);
  }

  if (mixedPaymentError) {
    return (
      <div id="gvrze-storefront" className="gvrze-storefront-checkout min-h-screen bg-[#F3F4F6]">
        <StorefrontNav variant="solid" />
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
          <h2 className="mt-4 text-xl font-bold text-[#111827]">Separate your payment methods</h2>
          <p className="mt-2 text-sm text-[#6B7280]">{mixedPaymentError}</p>
          <Link
            to="/gstore/cart"
            className="mt-6 inline-flex rounded-xl bg-[#111827] px-6 py-3 text-sm font-semibold text-white"
          >
            Back to cart
          </Link>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0) return <EmptyCartState />;

  // ── Validation ──────────────────────────────────────────────────────────────

  function validate(): boolean {
    const errs: Partial<Record<keyof FormState, string>> = {};

    if (!form.customerName.trim())    errs.customerName  = "Full name is required";
    const emailNorm = normalizeCheckoutEmail(form.customerEmail);
    if (!emailNorm) errs.customerEmail = "Email is required";
    else {
      const typo = suggestCheckoutEmailTypoFix(emailNorm);
      if (typo) errs.customerEmail = `Check your email domain — did you mean ${typo}?`;
      else if (!isValidCheckoutEmail(emailNorm)) errs.customerEmail = "Enter a valid email address";
    }

    const phoneErr = validateIndianPhone(form.customerPhone);
    if (phoneErr) errs.customerPhone = phoneErr;

    if (!form.shippingName.trim())   errs.shippingName  = "Recipient name is required";
    if (!form.shippingLine1.trim())  errs.shippingLine1 = "Address line 1 is required";
    if (!form.shippingCity.trim())   errs.shippingCity  = "City is required";
    if (!form.shippingState.trim())  errs.shippingState = "State is required";

    const pinErr = validateIndianPincode(form.shippingPincode);
    if (pinErr) errs.shippingPincode = pinErr;

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  // ── Build cart details ──────────────────────────────────────────────────────

  function buildDetails(): GstoreCheckoutDetails {
    return {
      customerName:    form.customerName.trim(),
      customerEmail:   form.customerEmail.trim(),
      customerPhone:   form.customerPhone.trim(),
      shippingName:    form.shippingName.trim(),
      shippingLine1:   form.shippingLine1.trim(),
      shippingLine2:   form.shippingLine2.trim(),
      shippingCity:    form.shippingCity.trim(),
      shippingState:   form.shippingState.trim(),
      shippingPincode: form.shippingPincode.trim(),
      shippingCountry: "India",
      deliveryNotes:   form.deliveryNotes.trim(),
      shippingMethod,
    };
  }

  // ── Navigate to result ──────────────────────────────────────────────────────

  function navToConfirmation(orderId: string, orderNumber: string, guestToken?: string) {
    if (!isBuyNow) clearCart();
    const search: Record<string, string> = { order_id: orderId, order_number: orderNumber };
    if (guestToken) {
      persistGuestToken(orderId, orderNumber, guestToken);
      search['guest_token'] = guestToken;
    }
    void navigate({ to: "/gstore/order-confirmation", search });
  }

  async function handleCashfreeGstorePayment(
    paymentSessionId: string,
    orderId: string,
    paymentId: string,
    orderNumber: string,
    providerOrderId: string,
    guestToken?: string,
  ) {
    setStatus("paying");
    const result = await openCashfreeCheckout({ paymentSessionId, mode: "sandbox" });
    if (result.error) {
      setFailedGateway("cashfree");
      throw new Error(gatewayFailureMessage("cashfree", result.error.message));
    }
    setStatus("verifying");
    if (guestToken) {
      await verifyGstoreGuestPaymentFn({
        data: {
          order_id: orderId,
          payment_id: paymentId,
          guest_token: guestToken,
          rzp_order_id: providerOrderId,
          rzp_payment_id: result.paymentDetails?.paymentId ?? "cashfree",
          rzp_signature: "cashfree-session",
          provider: "cashfree",
        },
      });
    } else {
      const { data: { session: authSession } } = await supabase.auth.getSession();
      await verifyGstorePaymentFn({
        data: {
          order_id: orderId,
          payment_id: paymentId,
          access_token: authSession?.access_token ?? "",
          rzp_order_id: providerOrderId,
          rzp_payment_id: result.paymentDetails?.paymentId ?? "cashfree",
          rzp_signature: "cashfree-session",
          provider: "cashfree",
        },
      });
    }
    setStatus("done");
    navToConfirmation(orderId, orderNumber, guestToken);
  }

  // ── Handle Razorpay one-time payment ───────────────────────────────────────

  async function handleRazorpayPayment(
    rzpOrderId: string,
    rzpKeyId: string,
    orderId: string,
    paymentId: string,
    orderNumber: string,
    guestToken?: string,
  ) {
    await loadGstoreRazorpayScript();
    setStatus("paying");

    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      openGstoreRazorpayCheckout({
        key:        rzpKeyId,
        order_id:   rzpOrderId,
        name:       "GVRZE Gstore",
        description: `Order ${orderNumber}`,
        prefill: {
          name:    form.customerName,
          email:   form.customerEmail,
          contact: form.customerPhone,
        },
        theme: { color: "#111827" },
        onFailed: (description) => {
          setStatus("failed");
          setErrorMsg(description);
          inflight.current = false;
          toast.error(description);
          finish();
        },
        handler: (response) => {
          void (async () => {
            setStatus("verifying");
            try {
              if (guestToken) {
                await verifyGstoreGuestPaymentFn({
                  data: {
                    order_id:       orderId,
                    payment_id:     paymentId,
                    guest_token:    guestToken,
                    rzp_order_id:   response.razorpay_order_id,
                    rzp_payment_id: response.razorpay_payment_id,
                    rzp_signature:  response.razorpay_signature,
                  },
                });
              } else {
                const { data: { session: authSession } } = await supabase.auth.getSession();
                await verifyGstorePaymentFn({
                  data: {
                    order_id:       orderId,
                    payment_id:     paymentId,
                    access_token:   authSession?.access_token ?? "",
                    rzp_order_id:   response.razorpay_order_id,
                    rzp_payment_id: response.razorpay_payment_id,
                    rzp_signature:  response.razorpay_signature,
                  },
                });
              }
              setStatus("done");
              navToConfirmation(orderId, orderNumber, guestToken);
            } catch (err) {
              const msg = err instanceof Error ? err.message : "Payment verification failed";
              setStatus("failed");
              setErrorMsg(msg);
              inflight.current = false;
              toast.error(msg);
            }
            finish();
          })();
        },
        modal: {
          ondismiss: () => {
            setStatus("cancelled");
            inflight.current = false;
            finish();
          },
        },
      });
    });
  }

  // ── Handle checkout submit ──────────────────────────────────────────────────

  async function handleCreditsCheckout() {
    if (inflight.current) return;
    if (!validate()) {
      toast.error("Please fix the form errors above.");
      return;
    }
    if (!user || guestMode) {
      toast.error("Sign in required", {
        description: "Credits checkout is available for signed-in explorers only.",
      });
      return;
    }
    if (balance !== null && balance < creditsDue) {
      toast.error("Not enough credits", {
        description: `You need ${creditsDue} credits for this order.`,
      });
      return;
    }

    inflight.current = true;
    setStatus("creating");
    setErrorMsg(null);
    const details = buildDetails();

    try {
      const {
        data: { session: authSession },
      } = await supabase.auth.getSession();
      if (!authSession?.access_token) {
        throw new Error("Session expired — please sign in again.");
      }

      const result = await createGstoreCreditsOrderFn({
        data: {
          items: checkoutItems,
          details,
          access_token: authSession.access_token,
          idempotency_key: idempotencyKey.current,
        },
      });

      const player = useProgressionStore.getState().player;
      useProgressionStore.getState().setPlayer({
        ...player,
        credits: result.new_balance,
      });
      void refreshProgression(user.id);

      if (result.requires_shipping_payment && result.shipping_payment_id) {
        toast.success("Credits applied", {
          description: `${result.credits_total} credits spent — complete express shipping payment.`,
        });

        if (result.mock_enabled) {
          setPendingOrder({
            orderId: result.order_id,
            paymentId: result.shipping_payment_id,
            orderNumber: result.order_number,
          });
          setStatus("paying");
          inflight.current = false;
          return;
        }

        if (!result.rzp_order_id || !result.rzp_key_id) {
          throw new Error("Payment gateway not configured for express shipping.");
        }

        await handleRazorpayPayment(
          result.rzp_order_id,
          result.rzp_key_id,
          result.order_id,
          result.shipping_payment_id,
          result.order_number,
        );
        if (!isBuyNow) clearCart();
        return;
      }

      if (!isBuyNow) clearCart();
      setStatus("done");
      toast.success("Order placed with credits", {
        description: `${result.credits_total} credits spent`,
      });
      navToConfirmation(result.order_id, result.order_number);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Credits checkout failed";
      setStatus("failed");
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      inflight.current = false;
    }
  }

  async function applyGstoreCoupon() {
    const code = couponInput.trim();
    if (!code || creditsCheckout) return;
    setCouponError(null);
    try {
      const { data: { session: authSession } } = await supabase.auth.getSession();
      const result = await quoteGvrzeCouponFn({
        data: {
          code,
          checkout_type: "gstore",
          amount_minor: subtotalMinor,
          ...(authSession?.access_token ? { access_token: authSession.access_token } : {}),
        },
      });
      if (!result.valid) {
        setCouponQuote(null);
        setCouponError(result.error);
        return;
      }
      setCouponQuote({
        code: result.code,
        percent: result.percent,
        discount_minor: result.discount_minor,
        message: result.message,
      });
      setCouponError(null);
    } catch (error) {
      setCouponQuote(null);
      setCouponError(error instanceof Error ? error.message : "Could not apply this coupon.");
    }
  }

  async function handleCheckout() {
    return handleCheckoutWithMockCapture();
  }

  async function handleCheckoutWithMockCapture() {
    if (inflight.current) return;
    if (!validate()) { toast.error("Please fix the form errors above."); return; }
    if (creditsCheckout) {
      void handleCreditsCheckout();
      return;
    }
    inflight.current = true;

    const isGuest = !user || guestMode;
    const details = buildDetails();

    setStatus("creating");
    setErrorMsg(null);

    try {
      let orderId: string;
      let orderNumber: string;
      let paymentId: string;
      let guestToken: string | undefined;
      let rzpOrderId: string | null;
      let rzpKeyId: string;
      let mockEnabledResult: boolean;
      let paymentSessionId: string | null = null;
      let orderProvider: "cashfree" | "razorpay" = selectedGateway === "razorpay" ? "razorpay" : "cashfree";

      if (isGuest) {
        const result = await createGstoreGuestOrderFn({
          data: {
            items:           checkoutItems,
            details,
            idempotency_key: idempotencyKey.current,
            ...(selectedGateway ? { provider: selectedGateway } : {}),
            ...(couponQuote?.code ? { coupon_code: couponQuote.code } : {}),
          },
        });
        orderId          = result.order_id;
        orderNumber      = result.order_number;
        paymentId        = result.payment_id;
        guestToken       = result.guest_token;
        rzpOrderId       = result.rzp_order_id ?? null;  // optional → null
        rzpKeyId         = result.rzp_key_id;
        mockEnabledResult = result.mock_enabled;
        paymentSessionId = result.payment_session_id ?? null;
        orderProvider = result.provider ?? orderProvider;
      } else {
        // AuthState has no session field — fetch the token live at submit time
        const { data: { session: authSession } } = await supabase.auth.getSession();
        const result = await createGstoreOrderFn({
          data: {
            items:           checkoutItems,
            details,
            access_token:    authSession?.access_token ?? "",
            idempotency_key: idempotencyKey.current,
            ...(selectedGateway ? { provider: selectedGateway } : {}),
            ...(couponQuote?.code ? { coupon_code: couponQuote.code } : {}),
          },
        });
        orderId          = result.order_id;
        orderNumber      = result.order_number;
        paymentId        = result.payment_id;
        rzpOrderId       = result.rzp_order_id ?? null;  // optional → null
        rzpKeyId         = result.rzp_key_id;
        mockEnabledResult = result.mock_enabled;
        paymentSessionId = result.payment_session_id ?? null;
        orderProvider = result.provider ?? orderProvider;
      }

      if (mockEnabledResult) {
        // exactOptionalPropertyTypes: spread guestToken only when defined
        setPendingOrder({ orderId, paymentId, orderNumber, ...(guestToken !== undefined && { guestToken }) });
        setStatus("paying");
        inflight.current = false;
        return;
      }

      if (orderProvider === "cashfree") {
        if (!paymentSessionId || !rzpOrderId) {
          throw new Error("Cashfree checkout session was not created.");
        }
        await handleCashfreeGstorePayment(
          paymentSessionId,
          orderId,
          paymentId,
          orderNumber,
          rzpOrderId,
          guestToken,
        );
        return;
      }

      if (!rzpOrderId || !rzpKeyId) {
        throw new Error("Payment gateway not configured.");
      }

      await handleRazorpayPayment(rzpOrderId, rzpKeyId, orderId, paymentId, orderNumber, guestToken);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setStatus("failed");
      setErrorMsg(msg);
      toast.error(msg);
      inflight.current = false;
    }
  }

  async function handleMockOutcome(outcome: "success" | "failed" | "cancel") {
    if (!pendingOrder) return;

    const { orderId, paymentId, orderNumber, guestToken } = pendingOrder;

    // Cancelled outcome: no server call needed — just show the cancelled UI
    // so the user can try again or choose a different option.
    if (outcome === "cancel") {
      setStatus("cancelled");
      return;
    }

    setStatus("verifying");

    // 30-second timeout guard so the UI never hangs indefinitely on a
    // network error or unresponsive server function.
    const TIMEOUT_MS = 30_000;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
    }, TIMEOUT_MS);

    try {
      if (guestToken) {
        await confirmMockGstoreGuestPaymentFn({
          data: { order_id: orderId, payment_id: paymentId, guest_token: guestToken, outcome },
        });
      } else {
        const { data: { session: authSession } } = await supabase.auth.getSession();
        if (!authSession?.access_token) {
          throw new Error("Session expired — please sign in again and retry.");
        }
        await confirmMockGstorePaymentFn({
          data: { order_id: orderId, payment_id: paymentId, access_token: authSession.access_token, outcome },
        });
      }

      if (timedOut) {
        // Server eventually responded but we already told the user it timed out —
        // show the error state; they can safely retry (idempotent RPC).
        setStatus("failed");
        setErrorMsg("Payment confirmation timed out. Please try again — your order was not charged.");
        return;
      }

      if (outcome === "success") {
        setStatus("done");
        navToConfirmation(orderId, orderNumber, guestToken);
      } else {
        // outcome === "failed"
        setStatus("failed");
        setErrorMsg("Mock payment failed — payment was declined. Please try a different test card.");
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Failed to process mock payment";

      // Surface a user-friendly version of common backend errors
      const friendlyMsg =
        raw.includes("Session expired") ? raw
        : raw.includes("not enabled")   ? "Mock payments are not enabled in this environment."
        : raw.includes("not found")      ? "Order not found — please start a new checkout."
        : `Payment confirmation failed: ${raw}`;

      setStatus("failed");
      setErrorMsg(friendlyMsg);
      toast.error(friendlyMsg);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // ── Field helpers (light-theme) ─────────────────────────────────────────────

  const inputBase =
    "w-full bg-white rounded-xl px-4 py-3 text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 transition-colors text-sm";

  function inputClass(key: keyof FormState) {
    return cn(
      inputBase,
      fieldErrors[key]
        ? "border border-red-400 focus:ring-red-100 focus:border-red-400"
        : "border border-[#E5E7EB] focus:ring-[#111827]/8 focus:border-[#374151]",
    );
  }

  function field(key: keyof FormState) {
    return {
      value:    form[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setForm(f => ({ ...f, [key]: e.target.value })),
      className: inputClass(key),
    };
  }

  const isLoading = status === "creating" || status === "verifying";

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    /*
     * gvrze-checkout wrapper:
     *   - Forces light background on the checkout content area, overriding
     *     the dark site theme for this route only.
     *   - Does NOT affect the global site nav, footer, or any other route.
     *   - pt-0: offsets the fixed GVRZE navbar (4.75 rem)
     *     so the checkout sub-header appears directly below the navbar, not
     *     hidden beneath it.  Every other page applies the same offset.
     */
    <div id="gvrze-storefront" className="gvrze-checkout min-h-screen bg-[#F3F4F6]">
      <StorefrontNav variant="solid" />

      {/* ── Checkout sub-header (Back to Store / Secure Checkout) ─────────── */}
      {/* Normal document flow — sits flush below the fixed navbar, no overlap. */}
      <div className="bg-white border-b border-[#E5E7EB]">
        {/*
          Mobile layout (< sm = < 640px):
            [←] [🔒 Secure Checkout]  [ml-auto]  [♥ 🛒 🔍]
          Desktop layout (≥ sm = ≥ 640px):
            [← Back to cart] [🔒 Secure Checkout]  [ml-auto]  [TEST MODE]
          The floating Gstore action icons (from GeostoreLayout) are hidden on
          mobile via checkout-light.css and shown on desktop as usual.
        */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-2 sm:gap-3">

          {/* Back link */}
          <Link
            to={isBuyNow ? "/gstore" : "/gstore/cart"}
            className="flex shrink-0 items-center gap-1.5 text-[#6B7280] hover:text-[#111827] transition-colors text-sm"
          >
            <ChevronRight className="w-4 h-4 rotate-180 shrink-0" />
            <span className="hidden sm:inline">{isBuyNow ? "Back to store" : "Back to cart"}</span>
          </Link>

          {/* Secure checkout label — shrinks gracefully so icons never overlap */}
          <div className="flex min-w-0 items-center gap-1.5">
            <div className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-[#111827] flex items-center justify-center">
              <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
            </div>
            <span className="font-semibold text-[#111827] text-sm sm:text-base truncate">
              Secure Checkout
            </span>
          </div>

          {/* TEST MODE badge — desktop only */}
          {(mockEnabled || testMode) && (
            <span className="hidden sm:flex shrink-0 ml-2 items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium px-3 py-1.5 rounded-full">
              <FlaskConical className="w-3.5 h-3.5" />
              TEST MODE
            </span>
          )}

          {/* ── Gstore action icons — mobile only ─────────────────────────────
              On desktop the floating action bar (GeostoreLayout) stays in place.
              On mobile (< 640px) that bar is hidden via checkout-light.css.
              These inline icons EXACTLY replicate the StorefrontNav icon buttons:
                • Same SF_ASSETS SVGs (icon-wishlist, icon-cart, icon-search)
                • Same ICON_BUTTON class (h-11 w-11 rounded-full opacity hover)
                • Same BADGE class (bg-black absolute counter)
                • Same routing (wishlist, cart) and GeostoreSearchButton modal
              Per the design spec: NO circular charcoal background, NO heart /
              shopping-bag lucide icons — only the original Figma SVG assets.
          ─────────────────────────────────────────────────────────────────── */}
          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:hidden">

            {/* Wishlist — outline bookmark icon (icon-wishlist.svg) */}
            <Link
              to="/gstore/wishlist"
              aria-label={wishlistCount > 0 ? `Wishlist, ${wishlistCount} items` : "Wishlist"}
              title="Wishlist"
              className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-opacity duration-200 hover:opacity-60 motion-reduce:transition-none"
            >
              <img
                src={SF_ASSETS.iconWishlist.src}
                width={SF_ASSETS.iconWishlist.width}
                height={SF_ASSETS.iconWishlist.height}
                alt=""
                aria-hidden="true"
                draggable={false}
              />
              {wishlistCount > 0 ? (
                <span className="absolute right-0.5 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold leading-none text-white">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              ) : null}
            </Link>

            {/* Cart — outline cart icon (icon-cart.svg) */}
            <Link
              to="/gstore/cart"
              aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
              title="Cart"
              className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-opacity duration-200 hover:opacity-60 motion-reduce:transition-none"
            >
              <img
                src={SF_ASSETS.iconCart.src}
                width={SF_ASSETS.iconCart.width}
                height={SF_ASSETS.iconCart.height}
                alt=""
                aria-hidden="true"
                draggable={false}
              />
              {cartCount > 0 ? (
                <span className="absolute right-0.5 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold leading-none text-white">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              ) : null}
            </Link>

            {/* Search — outline magnifying-glass icon (icon-search.svg).
                Uses GeostoreSearchButton's renderTrigger to open the full
                search modal while supplying our own SF_ASSETS icon trigger. */}
            <GeostoreSearchButton
              renderTrigger={({ onOpen }) => (
                <button
                  type="button"
                  onClick={onOpen}
                  aria-label="Search Gstore"
                  title="Search"
                  className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-opacity duration-200 hover:opacity-60 motion-reduce:transition-none"
                >
                  <img
                    src={SF_ASSETS.iconSearch.src}
                    width={SF_ASSETS.iconSearch.width}
                    height={SF_ASSETS.iconSearch.height}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                  />
                </button>
              )}
            />

          </div>

        </div>
      </div>

      {/* Mobile TEST MODE banner */}
      {(mockEnabled || testMode) && (
        <div className="sm:hidden bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center gap-2">
          <FlaskConical className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
          <span className="text-xs text-amber-700 font-medium">
            {mockEnabled ? "Test mode — simulated payment, no real charges" : "Razorpay TEST MODE — no live charges"}
          </span>
        </div>
      )}

      {!creditsCheckout ? (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 md:pt-6 pb-0">
          <p className={`text-[12px] leading-relaxed text-[#666] ${SF_UI_FONT}`}>
            Standard Gstore checkout with Razorpay.
          </p>
        </div>
      ) : null}

      {/* ── Main two-column layout ─────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-10 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 lg:gap-8 items-start">

        {/* ══ LEFT COLUMN: Forms ══════════════════════════════════════════════ */}
        <div className="space-y-5 min-w-0">

          {/* ── Guest / Auth toggle ── */}
          {!user && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <User className="w-4 h-4 text-[#6B7280]" />
                <span className="text-[#374151] text-sm">
                  Already have an account?{" "}
                  <span className="text-[#6B7280]">Sign in to track your orders easily.</span>
                </span>
              </div>

              {/* Mock-mode guest warning */}
              {mockEnabled && guestMode && (
                <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-3">
                  <FlaskConical className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700 leading-relaxed">
                    <strong>Test mode tip:</strong> Guest checkout requires the{" "}
                    <code className="bg-amber-100 px-1 rounded text-[0.68rem]">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
                    env var. The easiest way to test mock payments is to{" "}
                    <Link to="/auth/login" search={{ redirect: undefined }} className="underline font-medium">sign in</Link>{" "}
                    — authenticated checkout works without that key.
                  </p>
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setGuestMode(true)}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border transition-all",
                    guestMode
                      ? "bg-[#111827] text-white border-[#111827] shadow-sm"
                      : "border-[#E5E7EB] text-[#374151] hover:border-[#9CA3AF] bg-white",
                  )}
                >
                  <User className="w-4 h-4" />
                  Continue as Guest
                </button>
                <Link
                  to="/auth/login"
                  search={{ redirect: undefined }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border border-[#E5E7EB] text-[#374151] hover:border-[#9CA3AF] bg-white transition-all text-center"
                >
                  <UserCheck className="w-4 h-4" />
                  Sign In
                </Link>
              </div>
            </Card>
          )}

          {/* ── Contact Information ── */}
          <Card className="p-6">
            <h2 className="text-[#111827] font-semibold text-base mb-5 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#111827] text-white text-xs flex items-center justify-center font-bold flex-shrink-0">1</span>
              Contact Information
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-[#4B5563] text-sm font-medium mb-1.5">Full Name *</label>
                <input placeholder="Aryan Sharma" {...field("customerName")} />
                {fieldErrors.customerName && (
                  <p className="text-red-600 text-xs mt-1">{fieldErrors.customerName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#4B5563] text-sm font-medium mb-1.5">Email Address *</label>
                  <input type="email" placeholder="aryan@example.com" {...field("customerEmail")} />
                  {fieldErrors.customerEmail && (
                    <p className="text-red-600 text-xs mt-1">{fieldErrors.customerEmail}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[#4B5563] text-sm font-medium mb-1.5">Mobile Number *</label>
                  <div className="flex">
                    <span className="bg-[#F3F4F6] border border-r-0 border-[#E5E7EB] rounded-l-xl px-3 flex items-center text-[#6B7280] text-sm flex-shrink-0 font-medium">
                      +91
                    </span>
                    <input
                      type="tel"
                      placeholder="9876543210"
                      {...field("customerPhone")}
                      className={cn(
                        inputBase,
                        "rounded-l-none border-l-0",
                        fieldErrors.customerPhone
                          ? "border border-red-400 focus:ring-red-100 focus:border-red-400"
                          : "border border-[#E5E7EB] focus:ring-[#111827]/8 focus:border-[#374151]",
                      )}
                    />
                  </div>
                  {fieldErrors.customerPhone && (
                    <p className="text-red-600 text-xs mt-1">{fieldErrors.customerPhone}</p>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* ── Shipping Address ── */}
          <Card className="p-6">
            <h2 className="text-[#111827] font-semibold text-base mb-1 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#111827] text-white text-xs flex items-center justify-center font-bold flex-shrink-0">2</span>
              Shipping Address
            </h2>
            <p className="text-[#6B7280] text-xs mb-4 ml-8">{INDIA_SHIPPING_ONLY_MESSAGE}</p>
            {hasPhysical ? (
              <p className="gvrze-checkout-delivery-estimate" role="status">
                <Truck className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden />
                <span>{gstoreDeliveryEstimateLabel(shippingMethod)}</span>
              </p>
            ) : null}

            {savedAddresses.length > 0 ? (
              <div className="mb-5 space-y-2">
                {savedAddresses.map((row) => (
                  <label
                    key={row.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3",
                      selectedSavedAddressId === row.id
                        ? "border-[#111827] bg-[#F9FAFB]"
                        : "border-[#E5E7EB] bg-white",
                    )}
                  >
                    <input
                      type="radio"
                      name="saved-address"
                      className="mt-1"
                      checked={selectedSavedAddressId === row.id}
                      onChange={() => {
                        setSelectedSavedAddressId(row.id);
                        const mapped = checkoutFormFromAddress(row);
                        setForm((prev) => ({ ...prev, ...mapped }));
                        setFieldErrors({});
                      }}
                    />
                    <span className="min-w-0 text-sm text-[#374151]">
                      <span className="flex flex-wrap items-center gap-2 font-medium text-[#111827]">
                        {row.recipientName}
                        <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#6B7280]">
                          {gstoreAddressTypeLabel(row.addressType)}
                        </span>
                        {row.isDefault ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                            Default
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-[#6B7280]">
                        {row.line1}, {row.line2}
                        {row.landmark ? `, ${row.landmark}` : ""}, {row.city}, {row.state} {row.pincode}
                      </span>
                    </span>
                  </label>
                ))}
                <button
                  type="button"
                  className="text-xs font-medium text-[#111827] underline underline-offset-2"
                  onClick={() => setSelectedSavedAddressId("new")}
                >
                  Use a different address
                </button>
              </div>
            ) : null}

            <div className={cn("space-y-4", selectedSavedAddressId && selectedSavedAddressId !== "new" ? "hidden" : "")}>
              <div>
                <label className="block text-[#4B5563] text-sm font-medium mb-1.5">Recipient Name *</label>
                <input placeholder="Name on delivery label" {...field("shippingName")} />
                {fieldErrors.shippingName && (
                  <p className="text-red-600 text-xs mt-1">{fieldErrors.shippingName}</p>
                )}
              </div>

              <div>
                <label className="block text-[#4B5563] text-sm font-medium mb-1.5">Address Line 1 *</label>
                <input placeholder="Flat / House No., Building, Street" {...field("shippingLine1")} />
                {fieldErrors.shippingLine1 && (
                  <p className="text-red-600 text-xs mt-1">{fieldErrors.shippingLine1}</p>
                )}
              </div>

              <div>
                <label className="block text-[#4B5563] text-sm font-medium mb-1.5">
                  Address Line 2{" "}
                  <span className="text-[#9CA3AF] font-normal">(optional)</span>
                </label>
                <input placeholder="Area, Landmark" {...field("shippingLine2")} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[#4B5563] text-sm font-medium mb-1.5">City *</label>
                  <input placeholder="Mumbai" {...field("shippingCity")} />
                  {fieldErrors.shippingCity && (
                    <p className="text-red-600 text-xs mt-1">{fieldErrors.shippingCity}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[#4B5563] text-sm font-medium mb-1.5">State *</label>
                  <select {...field("shippingState")}>
                    {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {fieldErrors.shippingState && (
                    <p className="text-red-600 text-xs mt-1">{fieldErrors.shippingState}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[#4B5563] text-sm font-medium mb-1.5">PIN Code *</label>
                  <input placeholder="400001" maxLength={6} {...field("shippingPincode")} />
                  {fieldErrors.shippingPincode && (
                    <p className="text-red-600 text-xs mt-1">{fieldErrors.shippingPincode}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[#4B5563] text-sm font-medium mb-1.5">Country</label>
                <input
                  value="India"
                  readOnly
                  className="w-full bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-4 py-3 text-[#9CA3AF] cursor-not-allowed text-sm"
                />
              </div>

              <div>
                <label className="block text-[#4B5563] text-sm font-medium mb-1.5">
                  Delivery Notes{" "}
                  <span className="text-[#9CA3AF] font-normal">(optional)</span>
                </label>
                <textarea
                  placeholder="Leave at door, ring the bell, etc."
                  rows={2}
                  {...field("deliveryNotes")}
                  className={cn(
                    inputBase,
                    "resize-none",
                    "border border-[#E5E7EB] focus:ring-[#111827]/8 focus:border-[#374151]",
                  )}
                />
              </div>
            </div>
          </Card>

          {hasPhysical ? (
          <Card className="p-6">
            <h2 className="text-[#111827] font-semibold text-base mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#111827] text-white text-xs flex items-center justify-center font-bold flex-shrink-0">3</span>
              <Truck className="w-4 h-4 text-[#6B7280]" />
              Delivery Method
            </h2>

            <p className="gvrze-checkout-delivery-estimate" role="status">
              <Truck className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden />
              <span>{gstoreDeliveryEstimateLabel(shippingMethod)}</span>
            </p>

            <div className="space-y-3">
              {SHIPPING_OPTIONS.map(opt => {
                const previewBreakdown = computeShippingBreakdown(opt.value, hasPhysical, hasStickers);
                const previewShipping = previewBreakdown.totalMinor;
                const isFree = previewShipping === 0;
                const isSelected = shippingMethod === opt.value;

                return (
                  <label
                    key={opt.value}
                    className={cn(
                      "flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all",
                      isSelected
                        ? "border-[#111827] bg-[#F9FAFB] shadow-sm"
                        : "border-[#E5E7EB] hover:border-[#9CA3AF] bg-white",
                    )}
                  >
                    <input
                      type="radio"
                      name="shipping"
                      value={opt.value}
                      checked={isSelected}
                      onChange={() => setShippingMethod(opt.value)}
                      className="mt-0.5 accent-[#111827] flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("font-medium text-sm", isSelected ? "text-[#111827]" : "text-[#374151]")}>
                          {opt.label}
                        </span>
                        {isFree ? (
                          <span className="text-emerald-600 text-xs font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            FREE
                          </span>
                        ) : (
                          <span className="text-[#111827] text-xs font-semibold bg-[#F3F4F6] px-2 py-0.5 rounded-full border border-[#E5E7EB]">
                            +{formatInrPaise(previewShipping)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6B7280] mt-0.5">{opt.note}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </Card>
          ) : null}

          <GstoreCodComingSoonNotice />

          {/* ── Payment ── */}
          <Card className="p-6">
            <h2 className="text-[#111827] font-semibold text-base mb-5 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#111827] text-white text-xs flex items-center justify-center font-bold flex-shrink-0">{hasPhysical ? "4" : "3"}</span>
              <Lock className="w-4 h-4 text-[#6B7280]" />
              Payment
            </h2>

            {/* ── Error state ── */}
            {status === "failed" && (
              <div className="mb-4 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-red-700 text-sm">
                    {errorMsg?.includes("service role") || errorMsg?.includes("SERVICE_ROLE")
                      ? "Configuration required"
                      : "Payment failed"}
                  </p>
                  {errorMsg?.includes("service role") || errorMsg?.includes("SERVICE_ROLE") ? (
                    <div className="text-xs mt-1.5 text-red-600 space-y-1">
                      <p>
                        Guest checkout needs <code className="bg-red-100 px-1 rounded text-[0.68rem]">SUPABASE_SERVICE_ROLE_KEY</code> configured.
                      </p>
                      {mockEnabled && (
                        <p>
                          <strong>Quickest fix:</strong>{" "}
                          <Link to="/auth/login" search={{ redirect: undefined }} className="underline font-medium">Sign in</Link>{" "}
                          — authenticated mock payments work without that key.
                        </p>
                      )}
                      <p className="text-red-500">
                        Or add <code className="bg-red-100 px-1 rounded text-[0.68rem]">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
                        to <code className="bg-red-100 px-1 rounded text-[0.68rem]">.env.local</code> (get it from Supabase Dashboard → Project Settings → API).
                      </p>
                    </div>
                  ) : errorMsg ? (
                    <p className="text-xs mt-1 text-red-600">{errorMsg}</p>
                  ) : null}
                  {failedGateway === "cashfree" && rzpConfigured ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGateway("razorpay");
                        setFailedGateway(null);
                        setStatus("idle");
                        setErrorMsg(null);
                        inflight.current = false;
                        idempotencyKey.current = crypto.randomUUID();
                      }}
                      className="mt-2 text-xs underline text-red-600 hover:text-red-800 font-medium"
                    >
                      Try Razorpay →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setStatus("idle");
                        setErrorMsg(null);
                        inflight.current = false;
                        idempotencyKey.current = crypto.randomUUID();
                      }}
                      className="mt-2 text-xs underline text-red-600 hover:text-red-800 font-medium"
                    >
                      Try again →
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ── Cancelled state ── */}
            {status === "cancelled" && (
              <div className="mb-4 flex items-center gap-3 bg-[#F3F4F6] border border-[#E5E7EB] rounded-xl p-4">
                <X className="w-4 h-4 text-[#6B7280] flex-shrink-0" />
                <span className="text-sm text-[#374151]">Payment cancelled.</span>
                <button
                  type="button"
                  onClick={() => {
                    setStatus("idle");
                    inflight.current = false;
                    idempotencyKey.current = crypto.randomUUID();
                  }}
                  className="ml-auto text-xs underline text-[#374151] hover:text-[#111827] font-medium"
                >
                  Try again
                </button>
              </div>
            )}

            {/* ── Mock gateway — full payment experience ── */}
            {status === "paying" && mockEnabled && pendingOrder && (
              <div className="mb-4">
                <MockPaymentGateway
                  totalMinor={inrDueMinor}
                  orderNumber={pendingOrder.orderNumber}
                  onOutcome={(outcome) => void handleMockOutcome(outcome)}
                />
              </div>
            )}

            {/* ── Payment method info ── */}
            {(status === "idle" || status === "failed" || status === "cancelled") && (
              <div className="mb-5">
                {creditsCheckout ? (
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 space-y-1.5">
                    <p className="text-sm font-medium text-[#111827]">Pay with GVRZE Credits</p>
                    <p className="text-sm text-[#6B7280]">
                      {signedIn && balance !== null
                        ? `Balance: ${balance} credits · Product: ${creditsDue} credits`
                        : "Sign in to complete credits checkout."}
                    </p>
                    {shippingMinor > 0 ? (
                      <p className="text-xs text-[#374151]">
                        Express shipping is charged separately in INR ({formatInrPaise(shippingMinor)}).
                        Credits are not used for the shipping surcharge.
                      </p>
                    ) : null}
                  </div>
                ) : mockEnabled ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      <p className="text-sm text-amber-700 font-semibold">Test Mode — No real charges</p>
                    </div>
                    <CheckoutPaymentLogos logos={gstoreCheckoutLogosForGateway("mock")} />
                    <p className="text-xs text-amber-600">
                      UPI · Card · Net Banking · Wallets (all simulated)
                    </p>
                    <p className="text-xs text-amber-500">
                      Click "Pay" to open the test payment gateway with pre-filled test values.
                    </p>
                  </div>
                ) : gatewayAvailable ? (
                  <div className="gvrze-checkout-payment-stack">
                    {testMode ? (
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">
                        SANDBOX TEST MODE — no live charges
                      </p>
                    ) : null}
                    <PaymentGatewaySelector
                      gateways={gatewayList}
                      value={selectedGateway}
                      onChange={(id) => {
                        setSelectedGateway(id);
                        setFailedGateway(null);
                        setErrorMsg(null);
                      }}
                      disabled={isLoading}
                    />
                    <CheckoutPaymentLogos
                      logos={gstoreCheckoutLogosForGateway(selectedGateway === "cashfree" ? "cashfree" : "razorpay")}
                    />
                    <p className="text-sm text-[#6B7280]">
                      {selectedGateway === "razorpay"
                        ? "UPI · Credit / Debit Cards · Net Banking · Wallets"
                        : "UPI · Credit / Debit Cards"}
                    </p>
                    <p className="text-xs text-[#9CA3AF]">
                      {selectedGateway === "razorpay"
                        ? "Secured by Razorpay · 256-bit SSL encryption"
                        : "Secured by Cashfree · 256-bit SSL encryption"}
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-4 py-3 space-y-1">
                    <p className="text-sm text-[#374151] font-medium">Payment Temporarily Unavailable</p>
                    <p className="text-xs text-[#9CA3AF]">
                      The payment gateway is being configured. Please check back soon or contact support.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ── Pay button ── */}
            {(status === "idle" || status === "failed" || status === "cancelled") &&
              !configLoading &&
              (mockEnabled || gatewayAvailable || creditsCheckout) && (
                <button
                  type="button"
                  onClick={() => void handleCheckoutWithMockCapture()}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2.5 bg-[#111827] text-white py-4 rounded-xl font-bold text-base hover:bg-[#1F2937] active:bg-[#111827] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                >
                  {isLoading ? (
                    <span className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      {creditsCheckout
                        ? shippingMinor > 0
                          ? `Place order · ${creditsDue} credits + ${formatInrPaise(shippingMinor)} shipping`
                          : `Place order · ${creditsDue} credits`
                        : `Pay ${formatInrPaise(inrDueMinor)} with ${
                            selectedGateway === "razorpay" ? "Razorpay" : "Cashfree"
                          }`}
                    </>
                  )}
                </button>
              )}

            {/* ── Status overlays ── */}
            {status === "paying" && !mockEnabled && (
              <div className="text-center py-5">
                <div className="animate-spin w-7 h-7 border-2 border-[#E5E7EB] border-t-[#111827] rounded-full mx-auto mb-3" />
                <p className="text-sm text-[#6B7280]">
                  Complete payment in the {selectedGateway === "razorpay" ? "Razorpay" : "Cashfree"} window…
                </p>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  SANDBOX TEST MODE — use test cards or UPI. No live charges.
                </p>
              </div>
            )}

            {status === "creating" && (
              <div className="text-center py-5">
                <div className="animate-spin w-7 h-7 border-2 border-[#E5E7EB] border-t-[#111827] rounded-full mx-auto mb-3" />
                <p className="text-sm text-[#6B7280]">Creating your order…</p>
              </div>
            )}

            {status === "verifying" && (
              <div className="text-center py-5">
                <div className="animate-spin w-7 h-7 border-2 border-[#E5E7EB] border-t-[#111827] rounded-full mx-auto mb-3" />
                <p className="text-sm text-[#6B7280]">Verifying payment…</p>
              </div>
            )}

            <p className="text-xs text-[#9CA3AF] text-center mt-4">
              By placing this order, you agree to our{" "}
              <Link to="/disclaimer" className="underline hover:text-[#6B7280] transition-colors">Terms of Service</Link>
              {" "}and{" "}
              <Link to="/privacy-policy" className="underline hover:text-[#6B7280] transition-colors">Privacy Policy</Link>.
            </p>
          </Card>
        </div>

        {/* ══ RIGHT COLUMN: Order Summary ════════════════════════════════════ */}
        <aside className="lg:sticky lg:top-6 space-y-4">
          <Card className="p-5">

            {/* Summary heading */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[#111827] font-semibold text-base flex items-center gap-2">
                <Package className="w-4 h-4 text-[#6B7280]" />
                Order Summary
              </h2>
              <span className="text-xs text-[#6B7280] bg-[#F3F4F6] px-2.5 py-1 rounded-full border border-[#E5E7EB]">
                {checkoutItems.length} {checkoutItems.length === 1 ? "item" : "items"}
              </span>
            </div>

            {/* ── Line items ── */}
            <div className="space-y-4 mb-5">
              {checkoutItems.map((item, i) => {
                const p   = getProductPrice(item.slug);
                const img = productImageForSlug(item.slug);
                const lineTotal = creditsCheckout
                  ? (p?.creditPrice ?? 150) * item.quantity
                  : p
                    ? p.priceMinor * item.quantity
                    : 0;

                return (
                  <div key={i} className="flex items-start gap-3">
                    {/* Product thumbnail */}
                    {img ? (
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F3F4F6] flex-shrink-0 border border-[#E5E7EB]">
                        <img
                          src={img.src}
                          alt={img.alt}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-[#F3F4F6] flex-shrink-0 border border-[#E5E7EB] flex items-center justify-center">
                        <Package className="w-5 h-5 text-[#9CA3AF]" />
                      </div>
                    )}

                    {/* Product info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-[#111827] leading-snug truncate">
                        {p?.name ?? item.slug}
                      </p>
                      {Object.entries(item.options).length > 0 && (
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          {Object.entries(item.options).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                        </p>
                      )}
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={item.quantity <= 1 || isLoading}
                          onClick={() => changeItemQuantity(item, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center text-[#374151] disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[1.25rem] text-center text-xs font-semibold text-[#111827]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= 10 || isLoading}
                          onClick={() => changeItemQuantity(item, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center text-[#374151] disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {/* Line price */}
                    <div className="flex-shrink-0 text-right">
                      {creditsCheckout ? (
                        <span className="text-sm font-semibold text-[#111827]">{lineTotal} credits</span>
                      ) : p && gstoreTeeCompareAtMinorForSlug(item.slug) ? (
                        <StorefrontLaunchOfferPrice
                          variant="checkout"
                          compact
                          sellingMinor={p.priceMinor * item.quantity}
                          mrpMinor={
                            (gstoreTeeCompareAtMinorForSlug(item.slug) ?? 0) * item.quantity
                          }
                        />
                      ) : (
                        <span className="text-sm font-semibold text-[#111827]">
                          {formatInrPaise(lineTotal)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <hr className="border-[#E5E7EB] mb-4" />

            {!creditsCheckout ? (
              <div className="mb-4 space-y-2">
                <label htmlFor="gstore-coupon" className="text-xs font-medium uppercase tracking-wide text-[#6B7280]">
                  Coupon code
                </label>
                <div className="flex gap-2">
                  <input
                    id="gstore-coupon"
                    value={couponInput}
                    maxLength={40}
                    autoComplete="off"
                    placeholder="USERNAME20"
                    readOnly={Boolean(couponQuote)}
                    onChange={(event) => {
                      setCouponInput(event.target.value.toUpperCase());
                      setCouponError(null);
                    }}
                    className="h-11 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-3 text-sm"
                  />
                  {couponQuote ? (
                    <button
                      type="button"
                      className="h-11 shrink-0 rounded-lg border border-[#E5E7EB] px-3 text-sm font-medium"
                      onClick={() => {
                        setCouponQuote(null);
                        setCouponError(null);
                      }}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="h-11 shrink-0 rounded-lg bg-[#111827] px-3 text-sm font-medium text-white disabled:opacity-40"
                      disabled={!couponInput.trim() || status !== "idle"}
                      onClick={() => void applyGstoreCoupon()}
                    >
                      Apply
                    </button>
                  )}
                </div>
                {couponQuote ? (
                  <p className="text-xs text-emerald-700" role="status">
                    {couponQuote.message}
                  </p>
                ) : null}
                {couponError ? (
                  <p className="text-xs text-[#b91c1c]" role="alert">
                    {couponError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* ── Totals ── */}
            <div className="space-y-2.5 text-sm mb-5">
              {launchOfferSavingsMinor > 0 ? (
                <>
                  <div className="flex justify-between text-[#9CA3AF]">
                    <span>List subtotal (MRP)</span>
                    <span className="line-through">{formatInrPaise(listSubtotalMinor)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800">
                    <span>Launch offer</span>
                    <span className="font-medium">−{formatInrPaise(launchOfferSavingsMinor)}</span>
                  </div>
                </>
              ) : null}
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Subtotal</span>
                <span className="text-[#374151] font-medium">
                  {creditsCheckout ? `${creditsDue} credits` : formatInrPaise(subtotalMinor)}
                </span>
              </div>
              {membershipDiscountMinor > 0 ? (
                <div className="flex justify-between">
                  <span className="text-emerald-700">
                    {membershipDiscountLabel(gstoreDiscountBps) ?? "Member discount"}
                  </span>
                  <span className="font-medium text-emerald-700">
                    −{formatInrPaise(membershipDiscountMinor)}
                  </span>
                </div>
              ) : null}
              {couponQuote ? (
                <div className="flex justify-between">
                  <span className="text-emerald-700">
                    Coupon {couponQuote.code} ({couponQuote.percent}%)
                  </span>
                  <span className="font-medium text-emerald-700">
                    −{formatInrPaise(couponQuote.discount_minor)}
                  </span>
                </div>
              ) : null}
              {shippingBreakdown.stickerShippingMinor > 0 ? (
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Sticker shipping</span>
                  <span className="text-[#374151] font-medium">
                    {formatInrPaise(shippingBreakdown.stickerShippingMinor)}
                  </span>
                </div>
              ) : null}
              {shippingBreakdown.deliverySurchargeMinor > 0 ? (
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">
                    Express delivery ({SHIPPING_OPTIONS.find(o => o.value === "express")?.label ?? "Express"})
                  </span>
                  <span className="text-[#374151] font-medium">
                    {formatInrPaise(shippingBreakdown.deliverySurchargeMinor)}
                  </span>
                </div>
              ) : null}
              {shippingBreakdown.stickerShippingMinor === 0 &&
              shippingBreakdown.deliverySurchargeMinor === 0 &&
              hasPhysical ? (
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">
                    Shipping ({SHIPPING_OPTIONS.find(o => o.value === shippingMethod)?.label ?? shippingMethod})
                  </span>
                  <span className="text-emerald-600 font-semibold">FREE</span>
                </div>
              ) : null}
              {gstUiEnabled() && !creditsCheckout ? (
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">GST (included)</span>
                  <span className="text-[#9CA3AF]">{formatInrPaise(0)}</span>
                </div>
              ) : null}

              <hr className="border-[#E5E7EB]" />

              <div className="flex justify-between items-baseline pt-0.5">
                <div>
                  <span className="font-bold text-base text-[#111827]">
                    {creditsCheckout ? "INR due today" : "Total"}
                  </span>
                  {creditsCheckout ? (
                    <p className="text-[10px] text-[#9CA3AF] font-normal mt-0.5">
                      {shippingMinor > 0
                        ? "Product paid in credits · shipping in INR"
                        : "Product paid in credits only"}
                    </p>
                  ) : null}
                </div>
                <span className="font-bold text-lg text-[#111827]">
                  {creditsCheckout && shippingMinor === 0
                    ? "—"
                    : formatInrPaise(inrDueMinor)}
                </span>
              </div>
              {creditsCheckout ? (
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">Credits (product)</span>
                  <span className="font-medium text-[#111827]">{creditsDue} credits</span>
                </div>
              ) : null}
            </div>

            {/* ── Back link ── */}
            <Link
              to={isBuyNow ? "/gstore" : "/gstore/cart"}
              className="flex items-center gap-1 text-xs text-[#9CA3AF] hover:text-[#6B7280] transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5 rotate-180" />
              {isBuyNow ? "Back to store" : "Edit cart"}
            </Link>
          </Card>

      {(status === "creating" || status === "verifying") && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-white/80 px-6 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center shadow-xl">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#E5E7EB] border-t-[#111827]" />
            <p className="text-sm font-semibold text-[#111827]">
              {status === "creating" ? "Creating your order…" : "Verifying payment…"}
            </p>
            <p className="mt-1.5 text-xs text-[#6B7280]">Please wait. Do not refresh this page.</p>
          </div>
        </div>
      )}

          {/* ── Trust signals ── */}
          <Card className="p-5">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Secure checkout
            </p>
            <div className="space-y-3">
              {[
                {
                  icon: Lock,
                  iconClass: "bg-emerald-50 text-emerald-600",
                  title: "256-bit SSL secured checkout",
                  body: "Your connection is encrypted in transit.",
                },
                {
                  icon: ShieldCheck,
                  iconClass: "bg-sky-50 text-sky-600",
                  title: "Secure payment processing",
                  body: mockEnabled
                    ? "TEST MODE — simulated payment, no real charges."
                    : selectedGateway === "cashfree"
                      ? "Card and UPI payments are processed by Cashfree."
                      : "Payments are processed by Razorpay. Card numbers never touch GVRZE servers.",
                },
                {
                  icon: CheckCircle2,
                  iconClass: "bg-indigo-50 text-indigo-600",
                  title: "Protected customer information",
                  body: "Account and order details stay on authenticated GVRZE systems.",
                },
                {
                  icon: Truck,
                  iconClass: "bg-amber-50 text-amber-600",
                  title: gstoreDeliveryEstimateLabel(shippingMethod),
                  body: "An estimate only — courier timing can vary by PIN code.",
                },
              ].map(({ icon: Icon, iconClass, title, body }) => (
                <div key={title} className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFBFC] px-3 py-3">
                  <span className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full", iconClass)}>
                    <Icon className="h-5 w-5" strokeWidth={2.1} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug text-[#111827]">{title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[#6B7280]">{body}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
