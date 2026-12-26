import type { ReactNode } from "react";

import type { GstoreCheckoutPaymentLogo } from "@/features/store/lib/gstoreCheckoutPaymentLogos";

function Mark({ children, label }: { children: ReactNode; label: string }) {
  return (
    <span
      className="inline-flex h-9 min-w-[52px] items-center justify-center rounded-md border border-[#E5E7EB] bg-white px-2 shadow-[0_1px_2px_rgb(17_17_17_/_0.06)]"
      title={label}
      role="img"
      aria-label={label}
    >
      {children}
    </span>
  );
}

function LogoMark({ id, label }: GstoreCheckoutPaymentLogo) {
  if (id === "visa") {
    return (
      <Mark label={label}>
        <svg width="40" height="14" viewBox="0 0 40 14" aria-hidden="true">
          <text x="0" y="12" fontFamily="Arial, sans-serif" fontSize="13" fontWeight="800" fontStyle="italic" fill="#1A1F71">
            VISA
          </text>
        </svg>
      </Mark>
    );
  }
  if (id === "mastercard") {
    return (
      <Mark label={label}>
        <svg width="32" height="20" viewBox="0 0 32 20" aria-hidden="true">
          <circle cx="12" cy="10" r="8" fill="#EB001B" />
          <circle cx="20" cy="10" r="8" fill="#F79E1B" />
          <path d="M16 4.35a8 8 0 0 1 0 11.3 8 8 0 0 1 0-11.3z" fill="#FF5F00" />
        </svg>
      </Mark>
    );
  }
  if (id === "rupay") {
    return (
      <Mark label={label}>
        <svg width="46" height="14" viewBox="0 0 46 14" aria-hidden="true">
          <text x="0" y="11" fontFamily="Arial, sans-serif" fontSize="11" fontWeight="800" fill="#0B5CAB">
            RuPay
          </text>
        </svg>
      </Mark>
    );
  }
  if (id === "upi") {
    return (
      <Mark label={label}>
        <svg width="32" height="16" viewBox="0 0 32 16" aria-hidden="true">
          <text x="0" y="12" fontFamily="Arial, sans-serif" fontSize="12" fontWeight="800" fill="#097939">
            UPI
          </text>
        </svg>
      </Mark>
    );
  }
  if (id === "gpay") {
    return (
      <Mark label={label}>
        <svg width="48" height="16" viewBox="0 0 48 16" aria-hidden="true">
          <text x="0" y="12" fontFamily="Arial, sans-serif" fontSize="11" fontWeight="700">
            <tspan fill="#4285F4">G</tspan>
            <tspan fill="#EA4335">o</tspan>
            <tspan fill="#FBBC05">o</tspan>
            <tspan fill="#4285F4">g</tspan>
            <tspan fill="#34A853">le</tspan>
            <tspan fill="#5F6368"> Pay</tspan>
          </text>
        </svg>
      </Mark>
    );
  }
  if (id === "phonepe") {
    return (
      <Mark label={label}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <rect width="20" height="20" rx="5" fill="#5F259F" />
          <text x="4" y="14" fontFamily="Arial, sans-serif" fontSize="11" fontWeight="800" fill="#ffffff">
            Pe
          </text>
        </svg>
      </Mark>
    );
  }
  return (
    <Mark label={label}>
      <svg width="42" height="14" viewBox="0 0 42 14" aria-hidden="true">
        <text x="0" y="11" fontFamily="Arial, sans-serif" fontSize="11" fontWeight="800" fill="#00BAF2">
          paytm
        </text>
      </svg>
    </Mark>
  );
}

export function CheckoutPaymentLogos({ logos }: { logos: readonly GstoreCheckoutPaymentLogo[] }) {
  if (logos.length === 0) return null;
  return (
    <div
      className="gvrze-checkout-payment-logos flex flex-wrap items-center gap-2"
      aria-label="Accepted payment methods"
    >
      {logos.map((logo) => (
        <LogoMark key={logo.id} {...logo} />
      ))}
    </div>
  );
}