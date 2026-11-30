import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { GlassCard } from "@/components/shared/GlassCard";
import { SectionContainer } from "@/components/shared/SectionContainer";

import type { BillingCycle, PricingPlan, TierId } from "../data/plans";
import { PlanCard } from "./PlanCard";
import { PlanCardStack } from "./PlanCardStack";

/** Four-tier membership grid driven by the server catalog. */
export function PlanGrid({
  cycle,
  plans,
  loading = false,
  error = null,
  currentPlanTier = null,
}: {
  cycle: BillingCycle;
  plans: PricingPlan[];
  loading?: boolean;
  error?: string | null;
  /** From get_my_membership; null while loading for signed-in users. */
  currentPlanTier?: TierId | null;
}) {
  return (
    <section
      aria-labelledby="tiers-heading"
      className="pricing-tiers-section pb-[var(--space-section-sm)]"
    >
      <SectionContainer size="wide" className="min-w-0">
        <h2 id="tiers-heading" className="sr-only">
          Membership tiers
        </h2>

        {error ? (
          <GlassCard className="p-8 text-center text-sm text-foreground/60">
            Membership plans could not be loaded. {error}
          </GlassCard>
        ) : null}

        {!error && loading ? (
          <>
            <div className="pricing-tiers-grid hidden sm:grid">
              {Array.from({ length: 4 }, (_, i) => (
                <GlassCard key={i} className="h-[28rem] animate-pulse p-8" aria-hidden />
              ))}
            </div>
            <div className="pricing-card-stack-skeleton sm:hidden" aria-hidden>
              <GlassCard className="h-[22rem] animate-pulse p-6" />
            </div>
          </>
        ) : null}

        {!error && !loading && plans.length > 0 ? (
          <>
            <div className="pricing-tiers-grid hidden sm:grid">
              {plans.map((plan, i) => (
                <AnimatedSection key={plan.id} delay={i * 90} className="h-full min-w-0">
                  <PlanCard
                    plan={plan}
                    cycle={cycle}
                    isCurrentPlan={currentPlanTier !== null && plan.id === currentPlanTier}
                  />
                </AnimatedSection>
              ))}
            </div>
            <div className="sm:hidden">
              <PlanCardStack cycle={cycle} plans={plans} currentPlanTier={currentPlanTier} />
            </div>
          </>
        ) : null}
      </SectionContainer>
    </section>
  );
}
