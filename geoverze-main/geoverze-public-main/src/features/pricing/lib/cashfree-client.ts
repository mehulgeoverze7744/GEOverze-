/**
 * Official Cashfree Checkout JS SDK (v3) loader.
 * CDN documented at https://www.cashfree.com/docs/payments/online/web/redirect
 * Secrets never belong here.
 */

export type CashfreeCheckoutResult = {
  error?: { message?: string; code?: string };
  redirect?: boolean;
  paymentDetails?: {
    paymentId?: string;
    paymentStatus?: string;
  };
};

type CashfreeSdk = {
  checkout: (options: {
    paymentSessionId: string;
    redirectTarget?: "_modal" | "_self" | "_blank";
  }) => Promise<CashfreeCheckoutResult>;
};

declare global {
  interface Window {
    Cashfree?: (options: { mode: "sandbox" | "production" }) => CashfreeSdk;
  }
}

const CASHFREE_CDN = "https://sdk.cashfree.com/js/v3/cashfree.js";
let scriptPromise: Promise<void> | null = null;

export function loadCashfreeScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.Cashfree) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${CASHFREE_CDN}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Cashfree SDK failed to load.")));
      return;
    }
    const script = document.createElement("script");
    script.src = CASHFREE_CDN;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Cashfree SDK failed to load."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export async function openCashfreeCheckout(input: {
  paymentSessionId: string;
  mode?: "sandbox" | "production";
}): Promise<CashfreeCheckoutResult> {
  await loadCashfreeScript();
  const ctor = window.Cashfree;
  if (!ctor) throw new Error("Cashfree SDK did not load. Try refreshing the page.");
  const cashfree = ctor({ mode: input.mode ?? "sandbox" });
  return cashfree.checkout({
    paymentSessionId: input.paymentSessionId,
    redirectTarget: "_modal",
  });
}
