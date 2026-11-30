import { useState } from "react";

import { PageShell } from "@/components/layout/PageShell";

import { useMyMembership } from "../hooks/useMyMembership";
import { usePricingCatalog } from "../hooks/usePricingCatalog";
import { resolvePricingCurrentPlanTier } from "../lib/membership";
import type { BillingCycle } from "../data/plans";
import { BenefitGrid } from "./BenefitGrid";
import { ComparisonTable } from "./ComparisonTable";
import { CreatorMembership } from "./CreatorMembership";
import { PlanGrid } from "./PlanGrid";
import { PricingFaq } from "./PricingFaq";
import { PricingHero } from "./PricingHero";
import { WhyUpgrade } from "./WhyUpgrade";
import "../styles/pricing-layout.css";
import "../styles/pricing-page-light.css";

/** Pricing home — the full membership story. Nothing billable yet. */
export function PricingPage() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const { plans, comparisonGroups, loading, error } = usePricingCatalog();
  const { membership, loading: membershipLoading, signedIn } = useMyMembership();
  const currentPlanTier = resolvePricingCurrentPlanTier({
    signedIn,
    membershipLoading,
    membership,
  });

  return (
    <PageShell className="pricing-page">
      <PricingHero cycle={cycle} onCycleChange={setCycle} />
      <PlanGrid
        cycle={cycle}
        plans={plans}
        loading={loading}
        error={error}
        currentPlanTier={currentPlanTier}
      />
      <BenefitGrid />
      <WhyUpgrade />
      <ComparisonTable
        plans={plans}
        comparisonGroups={comparisonGroups}
        loading={loading}
        error={error}
      />
      <CreatorMembership />
      <PricingFaq />
    </PageShell>
  );
}
