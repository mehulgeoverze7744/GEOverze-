import type { CSSProperties } from "react";

import type { GstoreCheckoutPaymentLogo } from "@/features/store/lib/gstoreCheckoutPaymentLogos";
import { CHECKOUT_PAYMENT_LOGO_ASSETS } from "@/features/store/lib/checkoutPaymentLogoAssets";

function PaymentLogoBadge({ id, label }: GstoreCheckoutPaymentLogo) {
  const asset = CHECKOUT_PAYMENT_LOGO_ASSETS[id];
  return (
    <span
      className="inline-flex h-9 min-w-[52px] items-center justify-center rounded-md border border-[#E5E7EB] bg-white px-2.5 shadow-[0_1px_2px_rgb(17_17_17_/_0.06)]"
      title={label}
      role="img"
      aria-label={label}
    >
      <img
        src={asset.src}
        alt=""
        aria-hidden
        width={asset.maxWidth}
        height={asset.maxHeight}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="block max-h-[var(--payment-logo-max-h)] max-w-[var(--payment-logo-max-w)] w-auto h-auto object-contain object-center"
        style={
          {
            "--payment-logo-max-w": `${asset.maxWidth}px`,
            "--payment-logo-max-h": `${asset.maxHeight}px`,
          } as CSSProperties
        }
      />
    </span>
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
        <PaymentLogoBadge key={logo.id} {...logo} />
      ))}
    </div>
  );
}