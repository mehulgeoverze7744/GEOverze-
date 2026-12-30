/**
 * CheckoutScreen — /pricing/checkout?plan=<tier>&cycle=<monthly|annual>
 *
 * Payment paths (mutually exclusive):
 *
 *   1. MOCK MODE  (VITE_MOCK_PAYMENTS=true)
 *      → beginMockSubscription() creates pending DB records server-side.
 *      → MockPaymentGateway modal lets the tester choose Success/Fail/Cancel.
 *      → confirmMockSubscription() activates or cancels the subscription.
 *      → Never collects card details. Never contacts Razorpay.
 *
 *      To enable:
 *        Local:            VITE_MOCK_PAYMENTS=true in .env.local
 *        Vercel Preview:   VITE_MOCK_PAYMENTS=true (scope: Preview) → Redeploy
 *        Vercel Production: VITE_MOCK_PAYMENTS=true OR MOCK_PAYMENTS_ENABLED=true
 *                           (scope: Production) → Redeploy to bake into bundle.
 *                           Remove the variable when testing ends.
 *
 *   2. RAZORPAY  (VITE_RAZORPAY_KEY_ID is set)
 *      → createCheckoutSession() calls the Edge Function to create a
 *        Razorpay Subscription. The modal collects real payment.
 *      → Webhook activates the subscription server-side.
 *
 *   3. UNAVAILABLE  (neither mock nor Razorpay is configured)
 *      → Shows a clear "Payment unavailable" notice.
 *
 * Security rules (never violate):
 *   - Subscriptions are activated server-side only (SQL RPC or webhook).
 *   - inflight.current prevents duplicate payment windows.
 *   - VITE_MOCK_PAYMENTS (or MOCK_PAYMENTS_ENABLED) must be removed from
 *     Vercel Production after testing ends.
 *   - Mock RPCs (begin/confirm_mock_subscription) require authentication
 *     and are marked is_mock=true — never usable for real payment flow.
 */

import {
  Check,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Info,
  Lock,
  RefreshCw,
  Shield,
  Tag,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { GeoInput } from "@/components/shared/GeoField";
import { useAuthStore, selectUser } from "@/stores/authStore";

import type { BillingCycle, TierId } from "../data/plans";
import { TIER_ORDER } from "../data/plans";
import { usePricingCatalog } from "../hooks/usePricingCatalog";
import { useMyBilling } from "../hooks/useMyBilling";
import { supabase } from "@/lib/supabase/client";
import {
  createCheckoutSession,
  CheckoutSessionError,
} from "../lib/createCheckoutSession";
import { verifyRazorpaySubscriptionFn } from "../lib/subscriptionServerFns";
import {
  createMembershipCheckoutFn,
  getCheckoutGatewaysFn,
  markMembershipPaymentFailedFn,
  verifyMembershipPaymentFn,
} from "@/lib/payments/membershipGatewayCheckout.server";
import { PaymentGatewaySelector } from "../components/PaymentGatewaySelector";
import { openCashfreeCheckout } from "../lib/cashfree-client";
import type { CustomerGatewayId } from "@/lib/payments/types";
import type { GatewayAvailability } from "@/lib/payments/gatewaySelection";
import { gatewayFailureMessage } from "@/lib/payments/gatewaySelection";
import {
  customerFacingPaymentError,
  normalizeRazorpayCheckoutResponse,
} from "../lib/razorpayCheckoutResponse";
import {
  clearPendingRazorpaySubscriptionVerify,
  savePendingRazorpaySubscriptionVerify,
} from "../lib/razorpayCheckoutVerifySession";
import {
  loadRazorpayScript,
  getRazorpayKeyId,
  type RazorpayCheckoutOptions,
  type RazorpayError as RzpError,
} from "../lib/razorpay-client";
import {
  beginMockSubscription,
  beginMockUpgrade,
  generateIdempotencyKey,
  MockPaymentError,
  type MockSession,
} from "../lib/mock-payment";
import { formatInrRupees } from "../lib/formatInr";
import { quoteGvrzeCouponFn } from "@/lib/coupons/quoteCoupon.server";
import { GST_CONFIG, calcGst, subscriptionGstUiEnabled } from "../lib/gstConfig";
import {
  calcClientProration,
  generateUpgradeIdempotencyKey,
  type ProrationResult,
} from "../lib/proration";
import {
  describeMembershipCheckout,
  evaluateMembershipCheckoutIntent,
  membershipCheckoutBlockedMessage,
  pickMembershipForCheckout,
  type MembershipCheckoutRecord,
} from "../lib/membershipCheckoutGuard";
import {
  checkoutRenewalDisclaimer,
  checkoutTermsChargeAuthorisation,
  isOneTimeMembershipPlan,
} from "../lib/membershipPaymentModel";
import { MockPaymentGateway } from "../components/MockPaymentGateway";
import { usePaymentConfig } from "../hooks/usePaymentConfig";
import "../styles/checkout.css";
import "../styles/membership-checkout-typography.css";

/* ── URL param parsing ───────────────────────────────────────────────────── */

function useSafeSearch(): { plan: TierId; cycle: BillingCycle } {
  const raw = useSearch({ strict: false }) as Record<string, unknown>;
  const plan =
    typeof raw["plan"] === "string" && (TIER_ORDER as readonly string[]).includes(raw["plan"])
      ? (raw["plan"] as TierId)
      : "pro";
  const cycle =
    raw["cycle"] === "annual" || raw["cycle"] === "monthly"
      ? (raw["cycle"] as BillingCycle)
      : "monthly";
  return { plan, cycle };
}

/* ── Billing address ─────────────────────────────────────────────────────── */

type BillingDetails = {
  displayName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

const EMPTY_BILLING: BillingDetails = {
  displayName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
};

function validateBilling(d: BillingDetails): Partial<Record<keyof BillingDetails, string>> {
  const errors: Partial<Record<keyof BillingDetails, string>> = {};
  if (!d.displayName.trim()) errors.displayName = "Name is required";
  if (!d.line1.trim()) errors.line1 = "Address line 1 is required";
  if (!d.city.trim()) errors.city = "City is required";
  if (!d.state.trim()) errors.state = "State is required";
  if (!d.pincode.trim()) {
    errors.pincode = "PIN code is required";
  } else if (!/^\d{6}$/.test(d.pincode.trim())) {
    errors.pincode = "Enter a valid 6-digit PIN code";
  }
  return errors;
}

/* ── Component ───────────────────────────────────────────────────────────── */

export function CheckoutScreen() {
  const { plan: initialPlan, cycle: initialCycle } = useSafeSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore(selectUser);

  /**
   * Runtime payment config — reads from the server (process.env) so that
   * changing VITE_MOCK_PAYMENTS in Vercel takes effect WITHOUT a rebuild.
   * Falls back to build-time constants while loading.
   */
  // razorpayEnabled comes from the server runtime check (process.env).
  // This unifies mock + razorpay config reads so changing a Vercel env var
  // is reflected immediately on the next page load — no rebuild needed.
  const {
    mockEnabled,
    razorpayEnabled: razorpayReady,
    cashfreeEnabled,
    defaultGateway,
    gatewayAvailable,
    testMode,
    configLoading,
  } = usePaymentConfig();
  const [gatewayList, setGatewayList] = useState<GatewayAvailability[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<CustomerGatewayId | null>(null);
  const [failedGateway, setFailedGateway] = useState<CustomerGatewayId | null>(null);

  /* UI state */
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponQuote, setCouponQuote] = useState<{
    percent: number;
    discount_minor: number;
    payable_minor: number;
  } | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [billingDetails, setBillingDetails] = useState<BillingDetails>(EMPTY_BILLING);
  const [billingErrors, setBillingErrors] = useState<Partial<Record<keyof BillingDetails, string>>>({});
  const [showBillingAddress, setShowBillingAddress] = useState(true);

  /* Mock gateway state */
  const [mockSession, setMockSession] = useState<MockSession | null>(null);

  /* Plan data */
  const { plans, loading: catalogLoading, error: catalogError } = usePricingCatalog();
  const plan = plans.find((p) => p.id === initialPlan) ?? null;
  const price = plan?.prices[cycle];

  /* Current subscription state — used for upgrade detection */
  const { data: billingData, loading: billingLoading } = useMyBilling();

  const existingMembership: MembershipCheckoutRecord | null = (() => {
    if (!billingData?.subscriptionId && !billingData?.hasPendingAuthorization) return null;
    if (!billingData.isPaidMembership && !billingData.hasPendingAuthorization) return null;
    const row: MembershipCheckoutRecord = {
      id: billingData.subscriptionId ?? "checkout",
      plan_tier: billingData.hasPendingAuthorization
        ? (billingData.pendingPlanTier ?? billingData.tier)
        : billingData.tier,
      billing_interval: billingData.billingInterval,
      status: billingData.membershipStatus ?? (billingData.hasPendingAuthorization ? "pending" : "active"),
      current_period_start: billingData.periodStartIso,
      current_period_end: billingData.periodEndIso,
    };
    return pickMembershipForCheckout([row]);
  })();

  const membershipIntent = evaluateMembershipCheckoutIntent({
    existing: existingMembership,
    targetTier: plan?.id ?? initialPlan,
    targetInterval: cycle,
  });
  const membershipNotice = describeMembershipCheckout({
    action: membershipIntent.action,
    existingPlan: membershipIntent.existing?.plan_tier ?? existingMembership?.plan_tier ?? null,
    targetPlan: plan?.id ?? initialPlan,
  });
  const billingReady = !user || !billingLoading;
  const paymentAllowed = billingReady && membershipNotice.paymentAllowed;
  const isUpgrade = membershipIntent.action === "upgrade";
  const isBasicOneTime = isOneTimeMembershipPlan(plan?.id ?? initialPlan);

  /**
   * Client-side proration calculation for display.
   * Server always recalculates and validates — this is display-only.
   */
  const proration: ProrationResult | null = (() => {
    if (!isUpgrade || !billingData) return null;
    if (!billingData.periodStartIso || !billingData.periodEndIso) return null;
    if (billingData.currentPlanPriceRupees <= 0) return null;

    const targetPriceRupees = (() => {
      if (!plan) return 0;
      const p = plan.prices[cycle];
      if (p.amount === "Free") return 0;
      return parseFloat(p.amount.replace(/[^\d.]/g, ""));
    })();
    if (targetPriceRupees <= 0) return null;

    return calcClientProration({
      currentPriceRupees: billingData.currentPlanPriceRupees,
      targetPriceRupees,
      periodStartIso: billingData.periodStartIso,
      periodEndIso:   billingData.periodEndIso,
    });
  })();

  /* Duplicate-payment guard */
  const inflight = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void getCheckoutGatewaysFn().then((result) => {
      if (cancelled) return;
      setGatewayList(result.gateways);
      setSelectedGateway((current) => current ?? result.defaultProvider);
    }).catch(() => {
      if (!cancelled) setSelectedGateway(defaultGateway);
    });
    return () => {
      cancelled = true;
    };
  }, [defaultGateway]);

  /* ── GST calculation ──────────────────────────────────────────────────── */
  function getApproxRupees(): number {
    if (!plan) return 0;
    const p = plan.prices[cycle];
    if (p.amount === "Free") return 0;
    const numeric = parseFloat(p.amount.replace(/[^\d.]/g, ""));
    return isNaN(numeric) ? 0 : numeric;
  }

  const approxRupees = getApproxRupees();
  /**
   * For upgrade mode: use the server-calculated upgrade rupees (from proration).
   * For new subscriptions: use the catalog price as normal.
   */
  const effectiveRupees = isUpgrade && proration
    ? proration.upgradeRupees
    : approxRupees;
  const gst = calcGst(effectiveRupees);
  const displayTotal = couponQuote
    ? couponQuote.payable_minor / 100
    : gst.totalRupees > 0
      ? gst.totalRupees
      : effectiveRupees;

  /* Annual savings label */
  const annualSavingLabel = (() => {
    if (!plan || cycle !== "annual") return null;
    const monthly = plan.prices.monthly;
    const annual = plan.prices.annual;
    if (monthly.amount === "Free" || annual.amount === "Free") return null;
    const mRupees = parseFloat(monthly.amount.replace(/[^\d.]/g, ""));
    const aRupees = parseFloat(annual.amount.replace(/[^\d.]/g, ""));
    if (isNaN(mRupees) || isNaN(aRupees)) return null;
    const savings = mRupees * 12 - aRupees;
    if (savings <= 0) return null;
    return `Save ${formatInrRupees(savings)} vs monthly`;
  })();

  /* ── Helpers ──────────────────────────────────────────────────────────── */
  function handleBillingChange(field: keyof BillingDetails, value: string) {
    setBillingDetails((prev) => ({ ...prev, [field]: value }));
    if (billingErrors[field]) {
      setBillingErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
    }
  }

  async function handleApplyCoupon() {
    const code = coupon.trim().toUpperCase();
    if (!code) return;
    setCouponError(null);
    try {
      const { data: { session: authSession } } = await supabase.auth.getSession();
      const result = await quoteGvrzeCouponFn({
        data: {
          code,
          checkout_type: "membership",
          amount_minor: Math.round(effectiveRupees * 100),
          ...(authSession?.access_token ? { access_token: authSession.access_token } : {}),
        },
      });
      if (!result.valid) {
        setCouponApplied(null);
        setCouponQuote(null);
        setCouponError(result.error);
        return;
      }
      setCouponQuote({
        percent: result.percent,
        discount_minor: result.discount_minor,
        payable_minor: result.payable_minor,
      });
      setCouponApplied(result.message);
      setCouponError(null);
    } catch (error) {
      setCouponApplied(null);
      setCouponQuote(null);
      setCouponError(error instanceof Error ? error.message : "Could not apply this coupon.");
    }
  }

  /* Shared pre-payment validation */
  function validate(): boolean {
    if (!agreed) {
      toast.error("Please agree to the Terms before continuing.");
      return false;
    }
    if (!user) {
      toast.error("Sign in to continue to checkout.");
      return false;
    }
    const errors = validateBilling(billingDetails);
    if (Object.keys(errors).length > 0) {
      setBillingErrors(errors);
      setShowBillingAddress(true);
      toast.error("Please complete your billing details before continuing.");
      return false;
    }
    return true;
  }

  /**
   * Lightweight validation for mock mode.
   *
   * Billing address is intentionally skipped — it is NOT sent to
   * beginMockSubscription (the RPC only takes plan_tier, billing_interval,
   * and amounts). Requiring a real address for a simulated payment is
   * unnecessary friction when testing the subscription lifecycle.
   */
  function validateForMock(): boolean {
    if (!agreed) {
      toast.error("Please agree to the Terms before continuing.");
      return false;
    }
    if (!user) {
      toast.error("Sign in to continue to checkout.");
      return false;
    }
    return true;
  }

  /* ── MOCK payment handler ─────────────────────────────────────────────── */
  async function handleMockPay() {
    if (!plan || !price || !user || inflight.current) return;
    if (!paymentAllowed) return;
    if (!validateForMock()) return;

    inflight.current = true;
    setLoading(true);
    setPaymentError(null);

    try {
      /* ── Upgrade path ──────────────────────────────────────────────────── */
      if (isUpgrade) {
        const idempotencyKey = generateUpgradeIdempotencyKey(
          user.id,
          billingData?.tier ?? "basic",
          plan.id,
          cycle,
        );
        const session = await beginMockUpgrade({
          target_plan_tier: plan.id as "basic" | "pro" | "advance",
          billing_interval:  cycle,
          idempotency_key:   idempotencyKey,
        });
        setMockSession(session);
        return;
      }

      /* ── New subscription path ─────────────────────────────────────────── */
      const idempotencyKey = generateIdempotencyKey(user.id, plan.id, cycle);
      const session = await beginMockSubscription({
        plan_tier:            plan.id,
        billing_interval:     cycle,
        base_amount_minor:    couponQuote ? couponQuote.payable_minor : Math.round(gst.baseRupees * 100),
        gst_amount_minor:     couponQuote ? 0 : Math.round(gst.gstRupees * 100),
        charge_amount_minor:  couponQuote ? couponQuote.payable_minor : Math.round(gst.totalRupees * 100),
        idempotency_key:      idempotencyKey,
      });
      setMockSession(session);
    } catch (err) {
      inflight.current = false;
      const msg =
        err instanceof MockPaymentError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not start mock payment. Check your Supabase connection.";
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleCashfreePay() {
    if (!plan || !price || !user || inflight.current) return;
    if (!paymentAllowed) return;
    if (!validate()) return;

    inflight.current = true;
    setLoading(true);
    setPaymentError(null);

    try {
      const { data: auth } = await supabase.auth.getSession();
      const session = await createMembershipCheckoutFn({
        data: {
          access_token: auth.session?.access_token ?? "",
          plan_tier: plan.id as "basic" | "pro" | "advance",
          billing_interval: cycle,
          provider: "cashfree",
          ...(couponApplied && coupon.trim()
            ? { coupon_code: coupon.trim().toUpperCase() }
            : {}),
          billing_details: {
            display_name: billingDetails.displayName.trim(),
            line1: billingDetails.line1.trim(),
            city: billingDetails.city.trim(),
            state: billingDetails.state.trim(),
            pincode: billingDetails.pincode.trim(),
            ...(billingDetails.line2.trim() ? { line2: billingDetails.line2.trim() } : {}),
          },
        },
      });

      if (session.checkout_blocked || session.already_active) {
        inflight.current = false;
        setLoading(false);
        setPaymentError(
          membershipCheckoutBlockedMessage({
            checkoutBlocked: Boolean(session.checkout_blocked),
            alreadyActive: session.already_active,
            blockReason: session.block_reason ?? null,
            notice: membershipNotice,
          }),
        );
        return;
      }
      if (!session.payment_session_id) {
        throw new Error("Cashfree did not return a checkout session. Try Razorpay instead.");
      }

      const result = await openCashfreeCheckout({
        paymentSessionId: session.payment_session_id,
        mode: session.cashfree_mode,
      });
      if (result.error) {
        setFailedGateway("cashfree");
        await markMembershipPaymentFailedFn({
          data: {
            access_token: auth.session?.access_token ?? "",
            subscription_id: session.subscription_id,
            provider: "cashfree",
            reason: result.error.message ?? "cashfree_checkout_failed",
          },
        }).catch(() => undefined);
        throw new Error(gatewayFailureMessage("cashfree", result.error.message));
      }

      try {
        await verifyMembershipPaymentFn({
          data: {
            access_token: auth.session?.access_token ?? "",
            provider: "cashfree",
            subscription_id: session.subscription_id,
            ...(session.provider_order_id ? { provider_order_id: session.provider_order_id } : {}),
            ...(session.provider_subscription_id
              ? { provider_subscription_id: session.provider_subscription_id }
              : {}),
            ...(session.upgrade_payment_id ? { upgrade_payment_id: session.upgrade_payment_id } : {}),
          },
        });
        void navigate({
          to: "/pricing/payment-result",
          search: { status: "success", plan: plan.id, cycle, subscription_id: session.subscription_id },
        });
      } catch {
        void navigate({
          to: "/pricing/payment-result",
          search: { status: "processing", plan: plan.id, cycle, subscription_id: session.subscription_id },
        });
      }
    } catch (err) {
      inflight.current = false;
      const msg = err instanceof Error ? err.message : "Cashfree checkout failed.";
      setPaymentError(msg);
      setFailedGateway("cashfree");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  function handleGatewayPay() {
    if (selectedGateway === "cashfree") {
      void handleCashfreePay();
      return;
    }
    void handleRazorpayPay();
  }

  /* ── RAZORPAY payment handler ─────────────────────────────────────────── */
  async function handleRazorpayPay() {
    if (!plan || !price || !user || inflight.current) return;
    if (!paymentAllowed) return;
    if (!validate()) return;

    inflight.current = true;
    setLoading(true);
    setPaymentError(null);

    try {
      await loadRazorpayScript();

      const session = await createCheckoutSession({
        plan_tier: plan.id,
        billing_interval: cycle,
        ...(couponApplied && coupon.trim()
          ? { coupon_code: coupon.trim().toUpperCase() }
          : {}),
        billing_details: {
          display_name: billingDetails.displayName.trim(),
          line1: billingDetails.line1.trim(),
          city: billingDetails.city.trim(),
          state: billingDetails.state.trim(),
          pincode: billingDetails.pincode.trim(),
          ...(billingDetails.line2.trim() ? { line2: billingDetails.line2.trim() } : {}),
        },
      });

      if (session.checkout_blocked || session.already_active) {
        inflight.current = false;
        setLoading(false);
        setPaymentError(
          membershipCheckoutBlockedMessage({
            checkoutBlocked: Boolean(session.checkout_blocked),
            alreadyActive: session.already_active,
            blockReason: session.block_reason ?? null,
            notice: membershipNotice,
          }),
        );
        return;
      }

      const keyId = (session.razorpay_key_id || getRazorpayKeyId()).trim();
      if (!keyId) {
        throw new Error("Razorpay Key ID is missing on the server response.");
      }
      const RazorpayCtor = window.Razorpay;
      if (!RazorpayCtor) {
        throw new Error("Razorpay SDK did not load. Try refreshing the page.");
      }

      const useOrderCheckout =
        session.checkout_mode === "order" || Boolean(session.razorpay_order_id);
      if (useOrderCheckout && !session.razorpay_order_id) {
        throw new Error("Membership checkout is missing a Razorpay order id.");
      }
      if (!useOrderCheckout && !session.razorpay_subscription_id) {
        throw new Error("Membership checkout is missing a Razorpay subscription id.");
      }

      const checkoutOptions: RazorpayCheckoutOptions = {
        key: keyId,
        name: "GVRZE",
        description: `${plan.name} membership — ${cycle}`,
        image: "/assets/brand/gvrze-mark-light.png",
        prefill: {
          name: user.displayName ?? user.username ?? billingDetails.displayName,
          email: user.email,
        },
        notes: {
          checkout: session.is_upgrade ? "membership_upgrade" : "membership",
          internal_subscription_id: session.subscription_id,
          plan_tier: plan.id,
          billing_interval: cycle,
          ...(session.upgrade_payment_id
            ? { upgrade_payment_id: session.upgrade_payment_id }
            : {}),
        },
        theme: { color: "#1e3a5f" },
        handler: (response: unknown) => {
          void (async () => {
            const checkout = normalizeRazorpayCheckoutResponse(response);
            const paymentId = checkout.paymentId;
            const resultSearch = {
              plan: plan.id,
              cycle,
              subscription_id: session.subscription_id,
              ...(paymentId ? { payment_id: paymentId } : {}),
              ...(session.upgrade_payment_id
                ? { upgrade_payment_id: session.upgrade_payment_id }
                : {}),
            };
            const goToResult = (status: "success" | "processing" | "failed") => {
              void navigate({
                to: "/pricing/payment-result",
                search: { status, ...resultSearch },
              });
            };

            if (!paymentId || !checkout.signature) {
              goToResult("processing");
              return;
            }

            savePendingRazorpaySubscriptionVerify(session.subscription_id, {
              checkout,
              rzp_subscription_id: session.razorpay_subscription_id,
              rzp_order_id: session.razorpay_order_id,
              upgrade_payment_id: session.upgrade_payment_id ?? undefined,
            });

            try {
              const { data: auth } = await supabase.auth.getSession();
              await verifyRazorpaySubscriptionFn({
                data: {
                  access_token: auth.session?.access_token ?? "",
                  subscription_id: session.subscription_id,
                  rzp_payment_id: paymentId,
                  rzp_signature: checkout.signature,
                  ...(session.razorpay_order_id || checkout.orderId
                    ? { rzp_order_id: session.razorpay_order_id || checkout.orderId }
                    : {}),
                  ...(session.razorpay_subscription_id || checkout.subscriptionId
                    ? {
                        rzp_subscription_id:
                          session.razorpay_subscription_id || checkout.subscriptionId,
                      }
                    : {}),
                  ...(session.upgrade_payment_id
                    ? { upgrade_payment_id: session.upgrade_payment_id }
                    : {}),
                },
              });
              clearPendingRazorpaySubscriptionVerify(session.subscription_id);
              void queryClient.invalidateQueries({ queryKey: ["billing"] });
              void queryClient.invalidateQueries({ queryKey: ["librarySubscriptionTier"] });
              goToResult("success");
            } catch (verifyErr) {
              setPaymentError(customerFacingPaymentError(verifyErr));
              goToResult("processing");
            }
          })();
        },
        modal: {
          confirm_close: true,
          ondismiss: () => {
            setLoading(false);
            inflight.current = false;
            setPaymentError("Payment window closed. No charge was made — you can try again.");
            void (async () => {
              const { data: auth } = await supabase.auth.getSession();
              await markMembershipPaymentFailedFn({
                data: {
                  access_token: auth.session?.access_token ?? "",
                  subscription_id: session.subscription_id,
                  provider: "razorpay",
                  reason: "checkout_dismissed",
                },
              }).catch(() => undefined);
              void queryClient.invalidateQueries({ queryKey: ["billing"] });
            })();
            void navigate({
              to: "/pricing/payment-result",
              search: {
                status: "cancelled",
                plan: plan.id,
                cycle,
                subscription_id: session.subscription_id,
              },
            });
          },
        },
      };
      if (useOrderCheckout) {
        checkoutOptions.order_id = session.razorpay_order_id ?? "";
      } else {
        checkoutOptions.subscription_id = session.razorpay_subscription_id ?? "";
      }

      const rzp = new RazorpayCtor(checkoutOptions);

      rzp.on("payment.failed", (response: RzpError) => {
        setLoading(false);
        inflight.current = false;
        const desc =
          response.error.description ??
          "Payment failed. No amount was charged — please try again.";
        setPaymentError(desc);
        void (async () => {
          const { data: auth } = await supabase.auth.getSession();
          await markMembershipPaymentFailedFn({
            data: {
              access_token: auth.session?.access_token ?? "",
              subscription_id: session.subscription_id,
              provider: "razorpay",
              reason: desc,
            },
          }).catch(() => undefined);
          void queryClient.invalidateQueries({ queryKey: ["billing"] });
        })();
        void navigate({
          to: "/pricing/payment-result",
          search: {
            status: "failed",
            plan: plan.id,
            cycle,
            reason: desc,
            subscription_id: session.subscription_id,
          },
        });
      });

      rzp.open();
    } catch (err) {
      inflight.current = false;
      setLoading(false);
      const msg =
        err instanceof CheckoutSessionError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.";
      setPaymentError(msg);
      toast.error(msg);
    }
  }

  /* ── Render ─────────────────────────────────────────────────────────── */

  return (
    <>
      {/* Mock gateway modal — rendered outside the page flow for z-index */}
      {mockSession ? (
        <MockPaymentGateway
          session={mockSession}
          planName={plan?.name ?? initialPlan}
          planTier={initialPlan}
          billingCycle={cycle}
          onCancel={() => {
            setMockSession(null);
            inflight.current = false;
          }}
        />
      ) : null}

      <div id="gvrze-checkout">
        <div className="checkout-shell">
          <Breadcrumb
            items={[
              { label: "Home", to: "/" },
              { label: "Membership", to: "/pricing" },
              { label: "Checkout" },
            ]}
            className="checkout-crumb"
          />

            {!mockEnabled && razorpayReady && testMode ? (
              <div
                className="checkout-mock-banner"
                role="status"
                aria-label="Razorpay TEST MODE"
              >
                <FlaskConical size={14} strokeWidth={2} aria-hidden />
                <span>
                  <strong>RAZORPAY TEST MODE</strong>
                  {" "}Use Razorpay test cards and test UPI. No live charges.
                </span>
              </div>
            ) : null}

            {/* Mock mode indicator banner — TEST MODE — NO REAL PAYMENTS */}
            {mockEnabled ? (
              <div
                className="checkout-mock-banner"
                role="status"
                aria-label="TEST MODE — No real payments processed"
              >
                <FlaskConical size={14} strokeWidth={2} aria-hidden />
                <span>
                  <strong>TEST MODE — NO REAL PAYMENTS</strong>
                  {import.meta.env.DEV ? (
                    <>
                      {" "}Local mock mode active (<code>VITE_MOCK_PAYMENTS=true</code> in{" "}
                      <code>.env.local</code>). No amount will be charged.
                    </>
                  ) : (
                    <>
                      {" "}Authorized test mode — <code>VITE_MOCK_PAYMENTS=true</code> is set in
                      Vercel env vars. All subscriptions are labeled <strong>is_mock=true</strong>.
                      No real charge is made.
                    </>
                  )}
                </span>
              </div>
            ) : null}

          {catalogError ? (
            <div className="checkout-unavailable" role="alert">
              <Info className="checkout-unavailable__icon" size={16} />
              <span>Unable to load plan details. {catalogError}</span>
            </div>
          ) : null}

          {catalogLoading ? (
            <div className="checkout-grid">
              <div className="checkout-skeleton" style={{ height: "28rem" }} aria-hidden />
              <div className="checkout-skeleton" style={{ height: "36rem" }} aria-hidden />
            </div>
          ) : null}

          {!catalogLoading && !catalogError && !plan ? (
            <div className="checkout-unavailable" style={{ maxWidth: "32rem" }}>
              <Info className="checkout-unavailable__icon" size={16} />
              <div>
                Plan not found.{" "}
                <Link to="/pricing" className="underline underline-offset-2">
                  Return to pricing
                </Link>{" "}
                to choose a membership.
              </div>
            </div>
          ) : null}

          {!catalogLoading && !catalogError && plan ? (
            <div className="checkout-grid">
              {/* ── LEFT: Order Summary ─────────────────────────────────── */}
              <article className="checkout-summary" aria-label="Order summary">
                <p className="checkout-summary__kicker">Order summary</p>
                <h1 className="checkout-summary__plan-name">{plan.name}</h1>
                <p className="checkout-summary__positioning">{plan.positioning}</p>

                <div className="checkout-summary__price-block">
                  {price?.compareAt && !isUpgrade ? (
                    <span className="checkout-summary__compare-at">{price.compareAt}</span>
                  ) : null}
                  <span className="checkout-summary__price-amount">
                    {couponQuote ? formatInrRupees(couponQuote.payable_minor / 100) : price?.amount}
                  </span>
                  <span className="checkout-summary__price-cadence">{price?.cadence}</span>
                </div>
                {couponQuote && !isUpgrade ? (
                  <div className="checkout-gst-table" aria-label="Coupon discount">
                    <div className="checkout-gst-row">
                      <span>Original</span>
                      <span>{formatInrRupees(effectiveRupees)}</span>
                    </div>
                    <div className="checkout-gst-row">
                      <span>Coupon {coupon.trim().toUpperCase()} ({couponQuote.percent}%)</span>
                      <span>−{formatInrRupees(couponQuote.discount_minor / 100)}</span>
                    </div>
                    <div className="checkout-gst-row checkout-gst-row--total">
                      <span>Payable today</span>
                      <strong>{formatInrRupees(couponQuote.payable_minor / 100)}</strong>
                    </div>
                  </div>
                ) : null}

                {/* ── Upgrade proration breakdown ─────────────────────────── */}
                {isUpgrade && proration ? (
                  <div className="checkout-gst-table" aria-label="Upgrade pricing breakdown">
                    {/* Target plan full price (reference) */}
                    <div className="checkout-gst-row">
                      <span>{plan?.name} {cycle === "annual" ? "Annual" : "Monthly"}</span>
                      <span>{formatInrRupees(proration.gst.totalRupees + proration.creditRupees)}</span>
                    </div>
                    {/* Credit from unused current subscription */}
                    <div className="checkout-gst-row" style={{ color: "oklch(0.52 0.14 150)" }}>
                      <span>
                        {billingData?.planName ?? "Current plan"} credit
                        {proration.remainingDays > 0
                          ? ` (${proration.remainingDays}d remaining)`
                          : ""}
                      </span>
                      <span>−{formatInrRupees(proration.creditRupees)}</span>
                    </div>
                    <hr style={{ border: "none", borderTop: "1px solid oklch(0.9 0.01 0)", margin: "0.25rem 0" }} />
                    {/* Upgrade subtotal */}
                    <div className="checkout-gst-row">
                      <span>Upgrade amount</span>
                      <span>{formatInrRupees(proration.upgradeRupees)}</span>
                    </div>
                    {subscriptionGstUiEnabled() ? (
                      <div className="checkout-gst-row" style={{ opacity: 0.7 }}>
                        <span>of which {GST_CONFIG.taxLabel}</span>
                        <span>{formatInrRupees(proration.gst.gstRupees)}</span>
                      </div>
                    ) : null}
                    <div className="checkout-gst-row checkout-gst-row--total">
                      <span>Upgrade payment today</span>
                      <strong>{formatInrRupees(proration.upgradeRupees)}</strong>
                    </div>
                    {/* Renewal note */}
                    <div className="checkout-gst-row" style={{ marginTop: "0.5rem", opacity: 0.6, fontSize: "0.78rem" }}>
                      <span>Then {price?.amount} {price?.cadence} from {billingData?.renewsLabel ?? "next renewal"}</span>
                      <span />
                    </div>
                  </div>
                ) : null}

                {/* ── Tax breakdown (hidden until SUBSCRIPTION_GST_UI_ENABLED) ── */}
                {!isUpgrade && approxRupees > 0 && subscriptionGstUiEnabled() ? (
                  <div className="checkout-gst-table" aria-label="Tax breakdown">
                    <div className="checkout-gst-row">
                      <span>
                        {isBasicOneTime
                          ? `Basic membership (${cycle === "annual" ? "annual access" : "monthly access"}, one-time)`
                          : `Subscription (${cycle === "annual" ? "annual" : "monthly"})`}
                      </span>
                      <span>{formatInrRupees(gst.baseRupees)}</span>
                    </div>
                    <div className="checkout-gst-row">
                      <span>{GST_CONFIG.taxLabel}</span>
                      <span>{formatInrRupees(gst.gstRupees)}</span>
                    </div>
                    <div className="checkout-gst-row checkout-gst-row--total">
                      <span>Total payable</span>
                      <strong>{formatInrRupees(gst.totalRupees)}</strong>
                    </div>
                  </div>
                ) : null}

                {/* ── Upgrade badge ────────────────────────────────────────── */}
                {isUpgrade ? (
                  <div className="checkout-summary__promo-badge" aria-live="polite">
                    <span>⬆</span>
                    <span>
                      Upgrading from {billingData?.planName ?? "current plan"} —
                      prorated credit applied
                    </span>
                  </div>
                ) : null}

                {price?.compareAt && !isUpgrade ? (
                  <div className="checkout-summary__promo-badge" aria-live="polite">
                    <span>🎁</span>
                    <span>Introductory price applied</span>
                  </div>
                ) : null}
                {annualSavingLabel && !isUpgrade ? (
                  <div className="checkout-summary__promo-badge" aria-live="polite">
                    <span>✨</span>
                    <span>{annualSavingLabel}</span>
                  </div>
                ) : null}
                {price?.note && !isUpgrade ? (
                  <p className="checkout-summary__note">{price.note}</p>
                ) : null}

                <hr className="checkout-summary__divider" />

                <ul className="checkout-summary__features" aria-label="Plan features">
                  {plan.features.map((f) => (
                    <li key={f} className="checkout-summary__feature">
                      <Check className="checkout-summary__feature-icon" size={14} strokeWidth={2.4} aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>

                <p className="checkout-renew-note">
                  {isUpgrade && proration
                    ? `⬆ Upgrade payment today: ${formatInrRupees(proration.upgradeRupees)} (prorated). Then ${price?.amount} ${price?.cadence} from ${billingData?.renewsLabel ?? "next billing date"}. Automatic renewal depends on the gateway mandate you complete.`
                    : checkoutRenewalDisclaimer({
                        planTier: plan?.id ?? initialPlan,
                        billingInterval: cycle,
                        gateway: selectedGateway,
                        isUpgrade: false,
                      })}
                </p>
              </article>

              {/* ── RIGHT: Payment Form ─────────────────────────────────── */}
              <section className="checkout-form-card" aria-label="Payment details">
                <h2 className="checkout-form-card__title">
                  {isUpgrade
                    ? `Upgrade to ${plan?.name ?? initialPlan}`
                    : !paymentAllowed && billingReady && membershipNotice.action !== "create"
                      ? "Membership status"
                      : "Complete your membership"}
                </h2>

                {/* Billing cycle toggle */}
                <div>
                  <div className="checkout-cycle-row">
                    <span className="checkout-cycle-label">Billing</span>
                    <div className="checkout-cycle-tabs" role="group" aria-label="Billing cycle">
                      {(["monthly", "annual"] as BillingCycle[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          className="checkout-cycle-tab"
                          aria-pressed={cycle === c}
                          onClick={() => {
                            setCycle(c);
                            setPaymentError(null);
                            setCouponQuote(null);
                            setCouponApplied(null);
                            setCouponError(null);
                          }}
                        >
                          {c === "monthly" ? "Monthly" : "Annual"}
                        </button>
                      ))}
                    </div>
                    {cycle === "annual" && annualSavingLabel ? (
                      <span className="checkout-cycle-save-pill">{annualSavingLabel}</span>
                    ) : null}
                  </div>
                </div>

                {/* Promo code — upgrades keep catalog/proration pricing */}
                {!isUpgrade ? (
                <div>
                  <div className="checkout-coupon-row">
                    <GeoInput
                      id="checkout-coupon"
                      label="Promo code (optional)"
                      placeholder="USERNAME20"
                      value={coupon}
                      maxLength={32}
                      autoComplete="off"
                      onChange={(e) => {
                        setCoupon(e.target.value.toUpperCase());
                        setCouponApplied(null);
                        setCouponQuote(null);
                        setCouponError(null);
                      }}
                    />
                    <button
                      type="button"
                      className="checkout-coupon-apply-btn"
                      disabled={(!coupon.trim() && !couponQuote) || loading}
                      onClick={() => {
                        if (couponQuote) {
                          setCouponQuote(null);
                          setCouponApplied(null);
                          setCouponError(null);
                          return;
                        }
                        void handleApplyCoupon();
                      }}
                      aria-label={couponQuote ? "Remove coupon" : "Apply promo code"}
                    >
                      <Tag size={12} aria-hidden />
                      {couponQuote ? "Remove" : "Apply"}
                    </button>
                  </div>
                  {couponApplied ? (
                    <p className="checkout-coupon-feedback checkout-coupon-feedback--ok" role="status">
                      <Check size={12} strokeWidth={2.4} aria-hidden /> {couponApplied}
                    </p>
                  ) : null}
                  {couponError ? (
                    <p className="checkout-coupon-feedback checkout-coupon-feedback--err" role="alert">
                      {couponError}
                    </p>
                  ) : null}
                </div>
                ) : null}

                {/* Billing address */}
                <div className="checkout-billing-section">
                  <button
                    type="button"
                    className="checkout-billing-toggle"
                    aria-expanded={showBillingAddress}
                    onClick={() => setShowBillingAddress((v) => !v)}
                  >
                    <span>Billing address</span>
                    <span className="checkout-billing-toggle__required">Required</span>
                    {showBillingAddress
                      ? <ChevronUp size={15} strokeWidth={1.8} aria-hidden />
                      : <ChevronDown size={15} strokeWidth={1.8} aria-hidden />}
                  </button>

                  {showBillingAddress ? (
                    <div className="checkout-billing-fields">
                      <GeoInput id="billing-name" label="Full name / Business name" placeholder="Rahul Sharma"
                        value={billingDetails.displayName}
                        {...(billingErrors.displayName ? { error: billingErrors.displayName } : {})}
                        onChange={(e) => handleBillingChange("displayName", e.target.value)} />
                      <GeoInput id="billing-line1" label="Address line 1" placeholder="123, MG Road"
                        value={billingDetails.line1}
                        {...(billingErrors.line1 ? { error: billingErrors.line1 } : {})}
                        onChange={(e) => handleBillingChange("line1", e.target.value)} />
                      <GeoInput id="billing-line2" label="Address line 2 (optional)" placeholder="Apartment, floor, landmark"
                        value={billingDetails.line2}
                        onChange={(e) => handleBillingChange("line2", e.target.value)} />
                      <div className="checkout-billing-row2">
                        <GeoInput id="billing-city" label="City" placeholder="Bengaluru"
                          value={billingDetails.city}
                          {...(billingErrors.city ? { error: billingErrors.city } : {})}
                          onChange={(e) => handleBillingChange("city", e.target.value)} />
                        <GeoInput id="billing-state" label="State" placeholder="Karnataka"
                          value={billingDetails.state}
                          {...(billingErrors.state ? { error: billingErrors.state } : {})}
                          onChange={(e) => handleBillingChange("state", e.target.value)} />
                      </div>
                      <GeoInput id="billing-pincode" label="PIN code" placeholder="560001"
                        maxLength={6} inputMode="numeric"
                        value={billingDetails.pincode}
                        {...(billingErrors.pincode ? { error: billingErrors.pincode } : {})}
                        onChange={(e) => handleBillingChange("pincode", e.target.value.replace(/\D/g, ""))} />
                    </div>
                  ) : (
                    <p className="checkout-billing-collapsed-hint">
                      {Object.keys(billingErrors).length > 0
                        ? "⚠ Billing details required — please expand and complete."
                        : "Expand to add your billing address."}
                    </p>
                  )}
                </div>

                {user && billingReady && membershipNotice.action !== "create" ? (
                  <div
                    className={`checkout-membership-notice${
                      membershipNotice.action === "upgrade"
                        ? " checkout-membership-notice--upgrade"
                        : " checkout-membership-notice--blocked"
                    }`}
                    role="status"
                    aria-live="polite"
                  >
                    <p className="checkout-membership-notice__title">{membershipNotice.title}</p>
                    <p className="checkout-membership-notice__body">{membershipNotice.body}</p>
                    {membershipNotice.cta === "upgrade_pro" ? (
                      <Link
                        to="/pricing/checkout"
                        search={{ plan: "pro", cycle }}
                        className="checkout-pay-btn checkout-membership-notice__cta"
                      >
                        Upgrade to Pro
                      </Link>
                    ) : null}
                    {membershipNotice.cta === "manage" ? (
                      <Link
                        to="/billing"
                        className="checkout-pay-btn checkout-membership-notice__cta"
                      >
                        Manage Membership
                      </Link>
                    ) : null}
                  </div>
                ) : null}

                {!configLoading && !mockEnabled && gatewayList.length > 0 ? (
                  <PaymentGatewaySelector
                    gateways={gatewayList}
                    value={selectedGateway}
                    onChange={(id) => {
                      setSelectedGateway(id);
                      setPaymentError(null);
                    }}
                    disabled={loading}
                  />
                ) : null}

                {failedGateway === "cashfree" && razorpayReady ? (
                  <div className="checkout-unavailable" role="status">
                    <Info className="checkout-unavailable__icon" size={16} strokeWidth={1.8} />
                    <div>
                      Cashfree could not complete this payment. You can retry with Razorpay as a new transaction — the failed Cashfree payment is kept and is not marked successful.
                      <button
                        type="button"
                        className="checkout-retry-link"
                        onClick={() => {
                          setSelectedGateway("razorpay");
                          setPaymentError(null);
                          inflight.current = false;
                          setLoading(false);
                        }}
                      >
                        <RefreshCw size={11} aria-hidden /> Try Razorpay
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Terms */}
                <div className="checkout-terms-row">
                  <input id="checkout-terms" type="checkbox" className="checkout-terms-checkbox"
                    checked={agreed} aria-required="true"
                    onChange={(e) => setAgreed(e.target.checked)} />
                  <label htmlFor="checkout-terms" className="checkout-terms-label">
                    I agree to GVRZE's{" "}
                    <Link to="/terms" target="_blank" rel="noopener noreferrer">Terms of Service</Link>{" "}
                    and{" "}
                    <Link to="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</Link>
                    {checkoutTermsChargeAuthorisation({
                      planTier: plan?.id ?? initialPlan,
                      priceDisplay: isBasicOneTime
                        ? formatInrRupees(displayTotal)
                        : `${price?.amount ?? ""} ${price?.cadence ?? ""}`.trim(),
                      gstUiEnabled: subscriptionGstUiEnabled(),
                      isUpgrade: Boolean(isUpgrade && proration),
                      upgradeTodayRupees:
                        isUpgrade && proration ? formatInrRupees(proration.upgradeRupees) : undefined,
                      renewsAfterUpgrade:
                        isUpgrade && proration
                          ? `${price?.amount} ${price?.cadence} from ${billingData?.renewsLabel ?? "next renewal"}`
                          : undefined,
                    })}
                  </label>
                </div>

                {/* Not signed in */}
                {!user ? (
                  <div className="checkout-unavailable" role="status">
                    <Info className="checkout-unavailable__icon" size={16} strokeWidth={1.8} />
                    <div>
                      <Link to="/auth/login" search={{ redirect: undefined }} className="font-semibold underline underline-offset-2">Sign in</Link>{" "}
                      or{" "}
                      <Link to="/auth/signup" className="font-semibold underline underline-offset-2">create an account</Link>{" "}
                      to complete your purchase.
                    </div>
                  </div>
                ) : null}

                {/* Payment error */}
                {paymentError ? (
                  <div className="checkout-unavailable" role="alert" aria-live="assertive">
                    <Info className="checkout-unavailable__icon" size={16} strokeWidth={1.8} />
                    <div>
                      <span>{paymentError}</span>
                      <button type="button" className="checkout-retry-link"
                        onClick={() => { setPaymentError(null); inflight.current = false; setLoading(false); }}>
                        <RefreshCw size={11} aria-hidden /> Try again
                      </button>
                    </div>
                  </div>
                ) : null}

                {user && billingLoading ? (
                  <div className="checkout-unavailable" role="status">
                    <Info className="checkout-unavailable__icon" size={16} strokeWidth={1.8} />
                    <div>Checking your membership…</div>
                  </div>
                ) : null}

                {/* Config loading shimmer — prevents "unavailable" flash on first render */}
                {configLoading ? (
                  <div
                    className="checkout-unavailable"
                    role="status"
                    aria-label="Checking payment configuration…"
                    style={{ opacity: 0.5 }}
                  >
                    <Info className="checkout-unavailable__icon" size={16} strokeWidth={1.8} />
                    <div>Checking payment configuration…</div>
                  </div>
                ) : null}

                {/* ── CTA: MOCK mode — any authenticated user when mock mode is enabled ── */}
                {!configLoading && mockEnabled && user && paymentAllowed ? (
                  <button
                    type="button"
                    className={`checkout-pay-btn checkout-pay-btn--mock${loading ? " checkout-pay-btn--loading" : ""}`}
                    disabled={loading || !agreed || !paymentAllowed}
                    onClick={() => void handleMockPay()}
                    aria-busy={loading}
                    aria-label={
                      loading
                        ? "Starting mock payment…"
                        : isUpgrade
                          ? `Pay upgrade amount ${formatInrRupees(displayTotal)} (Mock Mode)`
                          : "Pay & Activate (Mock Mode)"
                    }
                  >
                    <FlaskConical size={14} strokeWidth={2} aria-hidden />
                    {loading
                      ? "Starting mock payment…"
                      : isUpgrade
                        ? `Pay ${formatInrRupees(displayTotal)} · Upgrade · Mock`
                        : `Pay ${formatInrRupees(displayTotal)} · Mock Mode`}
                  </button>
                ) : null}

                {/* ── CTA: selected gateway ───────────────────────────────────── */}
                {!configLoading && !mockEnabled && gatewayAvailable && user && paymentAllowed ? (
                  <button
                    type="button"
                    className={`checkout-pay-btn${loading ? " checkout-pay-btn--loading" : ""}`}
                    disabled={loading || !agreed || !paymentAllowed || !selectedGateway}
                    onClick={() => handleGatewayPay()}
                    aria-busy={loading}
                    aria-label={
                      loading
                        ? "Opening payment window…"
                        : isUpgrade
                          ? `Pay ${formatInrRupees(displayTotal)} to upgrade to ${plan.name}`
                          : isBasicOneTime
                            ? `Pay ${formatInrRupees(displayTotal)} one-time for ${plan.name}`
                            : `Pay ${formatInrRupees(displayTotal)} and activate ${plan.name}`
                    }
                  >
                    <Lock size={14} strokeWidth={2} aria-hidden />
                    {loading
                      ? "Opening payment window…"
                      : isUpgrade
                        ? `Pay ${formatInrRupees(displayTotal)} · Upgrade to ${plan.name}`
                        : isBasicOneTime
                          ? `Pay ${formatInrRupees(displayTotal)} one-time · ${plan.name}`
                          : `Pay ${formatInrRupees(displayTotal)} · ${plan.name}`}
                  </button>
                ) : null}

                {/* ── UNAVAILABLE notice — only when neither mock nor a live gateway ── */}
                {!configLoading && !mockEnabled && !gatewayAvailable ? (
                  <div className="checkout-unavailable" role="status">
                    <Info className="checkout-unavailable__icon" size={16} strokeWidth={1.8} />
                    <div>
                      <strong>Payment temporarily unavailable.</strong>{" "}
                      Our payment gateway is being configured.
                      {import.meta.env.DEV ? (
                        // Local dev: direct actionable hint
                        <>
                          {" "}To enable mock payments locally, add{" "}
                          <code style={{ fontSize: "0.75em" }}>VITE_MOCK_PAYMENTS=true</code>{" "}
                          to <code style={{ fontSize: "0.75em" }}>.env.local</code> and restart the dev server.
                        </>
                      ) : (
                        // Deployed build (Vercel Preview / Production)
                        <>
                          {" "}To enable mock checkout on a Vercel Preview deployment, add{" "}
                          <code style={{ fontSize: "0.75em" }}>VITE_MOCK_PAYMENTS=true</code>{" "}
                          as a <strong>Preview-only</strong> environment variable in the Vercel dashboard,
                          then trigger a new deployment. For production, configure{" "}
                          <code style={{ fontSize: "0.75em" }}>VITE_RAZORPAY_KEY_ID</code>.
                          {" "}Or{" "}
                          <a href="/contact" style={{ textDecoration: "underline" }}>contact us</a>.
                        </>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Back link */}
                <Link to="/pricing" className="checkout-back-link" aria-label="Back to pricing">
                  ← Back to pricing
                </Link>

                {/* Security note */}
                <p className="checkout-secure-note">
                  <Shield size={12} strokeWidth={1.8} aria-hidden />
                  {mockEnabled
                    ? "TEST MODE — No real payment processed. Subscription records are labeled is_mock=true."
                    : "Sandbox payments only. Cashfree is primary; Razorpay is the alternative. Card details are never stored by GVRZE."}
                </p>
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
