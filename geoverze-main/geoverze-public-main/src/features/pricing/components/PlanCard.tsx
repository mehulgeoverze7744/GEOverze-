import { Check, Lock } from "lucide-react";
import { memo, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useAuthStore, selectIsSignedIn } from "@/stores/authStore";

import { AnimatedBadge } from "@/components/shared/AnimatedBadge";
import { GeoButton } from "@/components/shared/GeoButton";
import { GlassCard } from "@/components/shared/GlassCard";
import { geoButtonVariants } from "@/components/shared/geoButtonVariants";
import { cn } from "@/lib/utils";

import type { BillingCycle, PricingPlan } from "../data/plans";
import { subscriptionGstUiEnabled } from "../lib/gstConfig";
import { resolvePlanCardLinkAction } from "../lib/planCardAction";

import "../../marketing/components/home-hero.css";

function activatePlanCardLink(event: KeyboardEvent<HTMLAnchorElement>) {
  if (event.key !== " ") return;
  event.preventDefault();
  event.currentTarget.click();
}

/**
 * Single membership tier column.
 *
 * The full card is one link (same destination as the CTA) except Advance,
 * which stays locked with a disabled control.
 */
export const PlanCard = memo(function PlanCard({
  plan,
  cycle,
  isCurrentPlan = false,
}: {
  plan: PricingPlan;
  cycle: BillingCycle;
  isCurrentPlan?: boolean;
}) {
  const isSignedIn = useAuthStore(selectIsSignedIn);
  const price = plan.prices[cycle];
  const locked = plan.id === "advance";
  const isFree = plan.id === "explorer";
  const linkAction = resolvePlanCardLinkAction({ plan, cycle, signedIn: isSignedIn });

  const cardInner = (
  <>
      <div
        className="pricing-plan-card__badge-row"
        role={isCurrentPlan || plan.badge ? "group" : undefined}
        aria-label={isCurrentPlan || plan.badge ? "Plan status" : undefined}
        aria-hidden={!(isCurrentPlan || plan.badge) || undefined}
      >
        <div className="pricing-plan-card__badge-slot pricing-plan-card__badge-slot--current">
          {isCurrentPlan ? (
            <span className="pricing-plan-card__current-badge">Current plan</span>
          ) : null}
        </div>
        <div className="pricing-plan-card__badge-slot pricing-plan-card__badge-slot--promo">
          {plan.badge ? (
            <AnimatedBadge className="pricing-plan-card__badge relative right-auto top-auto z-[1] max-w-full">
              {plan.badge}
            </AnimatedBadge>
          ) : null}
        </div>
      </div>

      <div className="relative min-w-0">
        <p className="text-[0.66rem] uppercase tracking-[0.3em] text-bronze">{plan.name}</p>
      </div>
      <p className="mt-3 text-sm text-foreground/50">{plan.positioning}</p>

      <div className="mt-7">
        {price.compareAt ? (
          <p className="text-sm text-foreground/45 line-through">{price.compareAt}</p>
        ) : null}
        <div className="flex items-baseline gap-2">
          <span className="font-light leading-none text-foreground text-[clamp(2.1rem,3.6vw,3rem)]">
            {price.amount}
          </span>
          <span className="text-xs uppercase tracking-[0.2em] text-foreground/50">
            {price.cadence}
          </span>
        </div>
      </div>
      <p className="pricing-plan-card__note mt-3 text-xs text-foreground/50">{price.note ?? ""}</p>

      <p className="pricing-plan-card__summary mt-6 text-sm leading-relaxed text-foreground/55">
        {plan.summary}
      </p>

      <div
        className={cn(
          "pricing-plan-store-perk-slot",
          !plan.storePerk && "pricing-plan-store-perk-slot--empty",
        )}
      >
        {plan.storePerk ? (
          <p className="pricing-plan-store-perk home-hero-cta shadow-none" role="note">
            {plan.storePerk}
          </p>
        ) : null}
      </div>

      <ul className="pricing-plan-card__features mt-8 space-y-3">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm text-foreground/65">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-bronze" strokeWidth={1.6} />
            {feature}
          </li>
        ))}
      </ul>

      <div className="pricing-plan-card__spacer mt-10 flex-1" />

      <div className="pricing-plan-card__cta flex flex-col">
        {locked ? (
          <GeoButton
            variant="secondary"
            disabled
            tabIndex={-1}
            className="w-full min-h-11 cursor-not-allowed disabled:opacity-90"
            aria-label="Advance plan coming soon"
          >
            <Lock className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
            Coming soon
          </GeoButton>
        ) : linkAction ? (
          <span
            className={cn(
              geoButtonVariants({ variant: linkAction.buttonVariant }),
              "pointer-events-none w-full min-h-11",
            )}
            aria-hidden="true"
          >
            {linkAction.ctaLabel}
          </span>
        ) : null}

        {!isFree && !locked ? (
          <p className="mt-2 text-center text-[0.6rem] text-foreground/35 tracking-wide">
            {subscriptionGstUiEnabled()
              ? "Prices incl. 18% GST · Billed in INR"
              : "Billed in INR"}
          </p>
        ) : null}
      </div>

      {locked ? (
        <div
          aria-hidden
          className="pricing-plan-card__frost pointer-events-none absolute inset-0 z-[2] rounded-[inherit] bg-charcoal/10 sm:backdrop-blur-[0.5px] backdrop-blur-0"
        />
      ) : null}
  </>
  );

  const cardClassName = cn(
    "pricing-plan-card relative flex h-full min-w-0 flex-col p-7 sm:p-8 xl:p-9",
    plan.featured && "pricing-plan-card--featured border-bronze/45 bronze-glow",
    locked && "pricing-plan-card--locked",
    linkAction && "pricing-plan-card--selectable",
  );

  if (!linkAction) {
    return (
      <div className="pricing-plan-card-action block h-full min-h-0 w-full min-w-0">
        <GlassCard
          strong={plan.featured}
          interactive={false}
          data-tier={plan.id}
          className={cardClassName}
          aria-disabled
        >
          {cardInner}
        </GlassCard>
      </div>
    );
  }

  return (
    <Link
      to={linkAction.to}
      {...(linkAction.search ? { search: linkAction.search } : {})}
      aria-label={linkAction.ariaLabel}
      className="pricing-plan-card-action group block h-full min-w-0 rounded-2xl no-underline text-inherit outline-none"
      onKeyDown={activatePlanCardLink}
    >
      <GlassCard
        strong={plan.featured}
        interactive
        data-tier={plan.id}
        className={cardClassName}
      >
        {cardInner}
      </GlassCard>
    </Link>
  );
});