import type { SubscriptionPlanRow } from "../data/fetchSubscriptionCatalog";
import type { ComparisonGroup, ComparisonValue } from "../data/comparison";
import type { TierId } from "../data/plans";
import { TIER_ORDER } from "../data/plans";
import { SOLO_QUIZ_ACCESS_LABEL, formatCompetitiveAllowanceLine } from "./gamingPlanAllowances";

function planByTier(plans: SubscriptionPlanRow[]): Partial<Record<TierId, SubscriptionPlanRow>> {
  return Object.fromEntries(plans.map((plan) => [plan.tier as TierId, plan])) as Partial<
    Record<TierId, SubscriptionPlanRow>
  >;
}

function valuesForTiers(
  plans: SubscriptionPlanRow[],
  resolver: (plan: SubscriptionPlanRow | undefined) => ComparisonValue,
): Record<TierId, ComparisonValue> {
  const byTier = planByTier(plans);
  return Object.fromEntries(TIER_ORDER.map((tier) => [tier, resolver(byTier[tier])])) as Record<
    TierId,
    ComparisonValue
  >;
}

function competitiveLimitValue(
  plan: SubscriptionPlanRow | undefined,
  mode: "pvp" | "multiplayer",
): ComparisonValue {
  if (!plan) return "—";
  const limit = mode === "pvp" ? plan.pvp_limit : plan.multiplayer_limit;
  if (limit == null) return "Unlimited";
  if (limit <= 0) return false;
  return `${limit} per calendar month`;
}

function creditBenefitValue(plan: SubscriptionPlanRow | undefined): ComparisonValue {
  if (!plan) return "—";
  if (plan.monthly_credit_grant === 0) return "Standard gameplay credits";
  return `${plan.monthly_credit_grant} membership credits/month`;
}

/** Builds the feature comparison matrix from the authoritative catalog. */
export function buildComparisonGroups(plans: SubscriptionPlanRow[]): ComparisonGroup[] {
  return [
    {
      title: "Playing",
      rows: [
        {
          feature: "Solo quizzes",
          detail: "Practice rounds against the computer — not counted against PvP or multiplayer.",
          values: valuesForTiers(plans, () => SOLO_QUIZ_ACCESS_LABEL),
        },
        {
          feature: "PvP duels",
          detail: "One-on-one private duels per calendar month.",
          values: valuesForTiers(plans, (plan) => competitiveLimitValue(plan, "pvp")),
        },
        {
          feature: "Multiplayer quizzes",
          detail: "Live rooms and group trivia per calendar month.",
          values: valuesForTiers(plans, (plan) => competitiveLimitValue(plan, "multiplayer")),
        },
        {
          feature: "Exclusive content",
          detail: "Seasonal atlases and member-only question packs.",
          values: {
            explorer: false,
            basic: false,
            pro: "Member packs",
            advance: "Everything, first",
          },
        },
      ],
    },
    {
      title: "Learning",
      rows: [
        {
          feature: "Glibrary benefits",
          detail: "Reading, bookmarking and deep-dive collections.",
          values: {
            explorer: "Browse and read",
            basic: "Browse and read",
            pro: "Full library and collections",
            advance: "Full library and collections",
          },
        },
        {
          feature: "Future AI features",
          detail: "AI coach, adaptive practice and explanations on demand.",
          values: { explorer: false, basic: false, pro: "On release", advance: "Early access" },
        },
      ],
    },
    {
      title: "Progress and rewards",
      rows: [
        {
          feature: "Rewards",
          detail: "Badges, seasonal trophies and reward drops.",
          values: {
            explorer: "Standard",
            basic: "Standard",
            pro: "Premium tier",
            advance: "Premium tier",
          },
        },
        {
          feature: "Membership credits",
          detail: "Monthly credit grants included with paid plans.",
          values: valuesForTiers(plans, creditBenefitValue),
        },
        {
          feature: "Credit rollover",
          detail: "How long membership credits stay available.",
          values: valuesForTiers(plans, (plan) =>
            plan ? `${plan.credit_rollover_months}-month rollover` : "—",
          ),
        },
      ],
    },
    {
      title: "Creating and support",
      rows: [
        {
          feature: "Creator Studio",
          detail: "Build quizzes, publish articles, track performance.",
          values: {
            explorer: false,
            basic: false,
            pro: "Read-only preview",
            advance: true,
          },
        },
        {
          feature: "Priority support",
          detail: "How quickly the team gets back to you.",
          values: {
            explorer: "Community",
            basic: "Community",
            pro: "48 hours",
            advance: "Priority queue",
          },
        },
      ],
    },
  ];
}

/** Human-readable competitive allowance for marketing chips. */
export function planCompetitiveSummary(plan: SubscriptionPlanRow): string {
  return `${formatCompetitiveAllowanceLine(plan.pvp_limit, "pvp")} · ${formatCompetitiveAllowanceLine(plan.multiplayer_limit, "multiplayer")}`;
}