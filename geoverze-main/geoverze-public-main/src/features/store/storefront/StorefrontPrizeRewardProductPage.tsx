import { Link, useNavigate } from "@tanstack/react-router";
import { Coins, Loader2, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { OwnedBadge } from "../components/OwnedBadge";
import { isComingSoonRewardSlug } from "../data/catalogAvailability";
import { categoryLabel } from "../data/taxonomy";
import type { Product } from "../data/products";
import { rewardShelfImageForSlug } from "../data/productImages";
import { storefrontRewardPageTitle } from "../data/storefrontRewards";
import { useCreditPurchase } from "../hooks/useCreditPurchase";
import { isProductOwned, useEntitlements } from "../hooks/useEntitlements";
import type { StoreCatalogueProduct } from "../lib/mergeCatalogue";
import { useStoreCreditsState } from "../lib/useStoreCredits";
import { RewardInsufficientCreditsNotice } from "./RewardInsufficientCreditsNotice";
import { StorefrontNav } from "./StorefrontNav";
import { SF_SHELL, SF_UI_FONT } from "./storefront-ui";

import "../storefront/storefront.css";

type StorefrontPrizeRewardProductPageProps = {
  product: Product | StoreCatalogueProduct;
  catalogueProduct?: StoreCatalogueProduct | undefined;
};

/** Light storefront PDP for listed prize rewards (PS5, iPhone Duo, GTA VI). Site footer comes from root layout only. */
export function StorefrontPrizeRewardProductPage({
  product,
  catalogueProduct,
}: StorefrontPrizeRewardProductPageProps) {
  const image = rewardShelfImageForSlug(product.slug);
  const pageTitle = storefrontRewardPageTitle(product);
  const credits = product.credits ?? catalogueProduct?.credits ?? 0;
  const { balance, signedIn, authReady } = useStoreCreditsState();
  const entitlements = useEntitlements();
  const { purchase, isPurchasing } = useCreditPurchase();
  const owned = isProductOwned(entitlements, product.slug);
  const comingSoon = product.comingSoon || isComingSoonRewardSlug(product.slug);
  const serverProductId = catalogueProduct?.serverProductId ?? null;
  const purchasable = Boolean(
    !comingSoon && catalogueProduct?.purchasable && serverProductId,
  );
  const affordable =
    !comingSoon && signedIn && balance !== null && credits > 0 && balance >= credits;
  const purchasing = isPurchasing(product.slug);
  const navigate = useNavigate();
  const [showInsufficient, setShowInsufficient] = useState(false);

  const balanceLabel =
    !authReady || balance === null ? "…" : balance.toLocaleString("en-IN");

  useEffect(() => {
    if (affordable) setShowInsufficient(false);
  }, [affordable, balance, credits, signedIn]);

  const handleClaim = () => {
    if (comingSoon || owned || purchasing) return;

    if (!signedIn) {
      void navigate({ to: "/auth/login" });
      return;
    }

    if (balance === null) return;

    if (credits > 0 && balance < credits) {
      setShowInsufficient(true);
      return;
    }

    setShowInsufficient(false);

    if (!serverProductId) {
      toast.error("Reward unavailable", {
        description:
          "This prize is not active in the catalogue yet. Please try again shortly or contact support if this continues.",
      });
      return;
    }

    if (!purchasable) {
      toast.error("Reward unavailable", {
        description:
          "This reward cannot be claimed right now. It may be inactive on the server catalogue.",
      });
      return;
    }

    void purchase({
      slug: product.slug,
      name: product.name,
      serverProductId,
    });
  };

  const description =
    product.description?.trim() || product.tagline || "";

  return (
    <div id="gvrze-storefront" className="gvrze-storefront-product gvrze-storefront-prize">
      <StorefrontNav variant="solid" />

      <main className="min-h-screen bg-[#f5f5f5]">
        <div className={`${SF_SHELL} pb-12 pt-5 md:pb-16 md:pt-6`}>
          <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
            <ol className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#888]">
              <li>
                <Link to="/geostore" className="transition-opacity hover:opacity-60">
                  Store
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to="/geostore/rewards" className="transition-opacity hover:opacity-60">
                  Rewards
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-black">{pageTitle}</li>
            </ol>
          </nav>

          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
            <div className="min-w-0 w-full">
              <div className="overflow-hidden rounded-[14px] border border-[#e8e8e8] bg-[#f3f3f3] shadow-[0_12px_28px_-18px_rgb(17_17_17_/_0.18)]">
                <div className="relative aspect-[4/3] w-full sm:aspect-[5/4] lg:aspect-[4/3]">
                  {image ? (
                    <img
                      src={image.src}
                      alt={image.alt}
                      className="absolute inset-0 h-full w-full object-contain object-center p-4 sm:p-6"
                    />
                  ) : null}
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-5 lg:sticky lg:top-24">
              <div>
                <p
                  className={cn(
                    "text-[11px] font-medium uppercase tracking-[0.18em] text-[#666]",
                    SF_UI_FONT,
                  )}
                >
                  {categoryLabel(product.category)}
                </p>
                <h1
                  className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-black md:text-[36px]"
                  style={{ fontFamily: "var(--sf-font-body)" }}
                >
                  {pageTitle}
                </h1>
                {product.tagline ? (
                  <p className="mt-3 text-[15px] leading-relaxed text-[#555] md:text-base">
                    {product.tagline}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#e0e0e0] bg-white px-4 py-2">
                  <Coins className="h-4 w-4 text-[#8EB8D4]" strokeWidth={1.75} aria-hidden />
                  <span className={cn("text-base font-bold tabular-nums text-black", SF_UI_FONT)}>
                    {credits.toLocaleString("en-IN")} credits
                  </span>
                </div>
                {owned ? <OwnedBadge /> : null}
              </div>

              <div className="space-y-2">
                <p className="text-sm leading-relaxed text-[#555]">
                  {comingSoon ? (
                    "This reward is coming soon and cannot be claimed yet."
                  ) : !signedIn ? (
                    <>
                      <Link
                        to="/auth/login"
                        className="font-semibold text-black underline-offset-2 hover:underline"
                      >
                        Sign in
                      </Link>{" "}
                      to view your credit balance and claim this reward.
                    </>
                  ) : (
                    <>
                      Your balance:{" "}
                      <span className="font-semibold tabular-nums text-black">{balanceLabel}</span>{" "}
                      credits
                      {affordable && !owned
                        ? " — enough to claim."
                        : !owned && credits > 0
                          ? "."
                          : null}
                    </>
                  )}
                </p>
              </div>

              {showInsufficient &&
              !comingSoon &&
              signedIn &&
              balance !== null &&
              balance < credits ? (
                <RewardInsufficientCreditsNotice
                  requiredCredits={credits}
                  balanceCredits={balance}
                />
              ) : null}

              <div className="pt-2 sm:pt-3">
                {comingSoon ? (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className={cn(
                      "inline-flex min-h-[48px] w-full max-w-[min(100%,16rem)] cursor-not-allowed items-center justify-center rounded-full border border-black bg-black px-8 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:ring-offset-2",
                      SF_UI_FONT,
                    )}
                  >
                    COMING SOON
                  </button>
                ) : !signedIn ? (
                  <button
                    type="button"
                    onClick={() => void navigate({ to: "/auth/login" })}
                    className={cn(
                      "inline-flex min-h-[48px] w-full max-w-[min(100%,16rem)] items-center justify-center rounded-full border border-black bg-black px-8 text-sm font-semibold text-white transition-colors hover:bg-[#1a1a1a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:ring-offset-2",
                      SF_UI_FONT,
                    )}
                  >
                    Sign in to claim
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={owned || purchasing || !authReady}
                    onClick={handleClaim}
                    className={cn(
                      "inline-flex min-h-[48px] w-full max-w-[min(100%,16rem)] items-center justify-center gap-2 rounded-full border px-8 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:ring-offset-2",
                      SF_UI_FONT,
                      owned
                        ? "cursor-default border-[#e5e7eb] bg-[#f5f5f5] text-[#888]"
                        : "border-black bg-black text-white hover:bg-[#1a1a1a]",
                    )}
                  >
                    {purchasing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        Claiming…
                      </>
                    ) : owned ? (
                      "In your library"
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
                        Claim
                      </>
                    )}
                  </button>
                )}
              </div>

              {description ? (
                <div className="sfpp-desc-body border-t border-[#e5e7eb] pt-5">
                  <h2 className={cn("text-[11px] font-medium uppercase tracking-[0.16em] text-[#666]", SF_UI_FONT)}>
                    About this reward
                  </h2>
                  <p className="mt-2 font-normal text-sm leading-relaxed text-[#555]">{description}</p>
                </div>
              ) : null}

              {product.features.length > 0 ? (
                <ul className="space-y-2 border-t border-[#e5e7eb] pt-5">
                  {product.features.map((feature) => (
                    <li key={feature} className="text-sm text-[#555]">
                      · {feature}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}