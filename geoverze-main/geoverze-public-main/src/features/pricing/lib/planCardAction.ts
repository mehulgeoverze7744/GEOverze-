import type { BillingCycle, PricingPlan } from "../data/plans";

export type PlanCardLinkAction = {
  to: "/" | "/auth/signup" | "/pricing/checkout";
  search?: { plan: string; cycle: BillingCycle };
  ariaLabel: string;
  ctaLabel: string;
  buttonVariant: "primary" | "secondary";
};

/** Same destinations as the plan card CTA — used for whole-card navigation. */
export function resolvePlanCardLinkAction(input: {
  plan: PricingPlan;
  cycle: BillingCycle;
  signedIn: boolean;
}): PlanCardLinkAction | null {
  const { plan, cycle, signedIn } = input;

  if (plan.id === "advance") {
    return null;
  }

  if (plan.id === "explorer") {
    if (signedIn) {
      return {
        to: "/",
        ariaLabel: "Go to your GVRZE dashboard",
        ctaLabel: "Start exploring",
        buttonVariant: "secondary",
      };
    }
    return {
      to: "/auth/signup",
      ariaLabel: "Create a free GVRZE account — no card needed",
      ctaLabel: "Start free — no card needed",
      buttonVariant: "secondary",
    };
  }

  return {
    to: "/pricing/checkout",
    search: { plan: plan.id, cycle },
    ariaLabel: `${plan.cta} — ${plan.name} membership`,
    ctaLabel: plan.cta,
    buttonVariant: plan.featured ? "primary" : "secondary",
  };
}