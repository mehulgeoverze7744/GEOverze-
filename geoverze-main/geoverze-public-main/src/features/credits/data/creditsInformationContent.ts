/**
 * Credits information page copy — derived from live progression/Gstore rules.
 * Amounts and policies must match CREDIT_RULES, ledger entry types, and checkout behaviour.
 */

import { CREDIT_EXPIRY_NOTE, CREDIT_RULES } from "../../progression/data/credits.ts";

export const CREDITS_PAGE_TAGLINE = "Play. Earn. Unlock more." as const;

export const CREDITS_EARN_HEADING = "How to Earn Credits" as const;

export const CREDITS_EARN_INTRO =
  "Play games, challenge other players and earn credits as you progress through GVRZE." as const;

export const CREDITS_PVP_NOTE =
  "Rewards reset according to the calendar month." as const;

export const CREDITS_MULTIPLAYER_EXPLANATION =
  "Finish in the top three when a multiplayer match is completed and its results are successfully settled on the server." as const;

export const CREDITS_MULTIPLAYER_PLACEMENTS = [
  { place: "1st Place", award: "+5 Credits" },
  { place: "2nd Place", award: "+3 Credits" },
  { place: "3rd Place", award: "+2 Credits" },
] as const;

export const CREDITS_SOLO_QUIZ_POINTS = [
  "Complete eligible quizzes.",
  "Submit your answers while signed in.",
  "Earn credits based on quiz configuration and your score.",
  "Check your result screen and credit history to see your rewards.",
] as const;

export const CREDITS_SOLO_QUIZ_NOTE = "Not every quiz awards credits." as const;

export const CREDITS_MEMBERSHIP_POINTS = [
  "Basic and Pro memberships may include monthly credit grants.",
  "Credits are added to your wallet according to the membership configuration.",
] as const;

export const CREDITS_IMPORTANT_RULES = [
  "Only eligible games and quizzes award credits.",
  "PvP and multiplayer rewards are calculated server-side.",
  "Rewards are subject to the existing monthly limits and eligibility rules.",
  "Credits are associated with the authenticated user's wallet.",
  "Daily and weekly challenges are not necessarily credit-earning activities.",
] as const;

export type CreditsEarningMethod = {
  id: string;
  title: string;
  description: string;
  detail?: string;
  status: "active" | "unavailable";
};

/** Earning methods backed by server settlement or documented UI rules. */
export const CREDITS_EARNING_METHODS: readonly CreditsEarningMethod[] = [
  {
    id: "pvp",
    title: "PvP duel victories",
    description:
      "Win head-to-head quiz duels against other signed-in players. Rewards are tracked per calendar month.",
    detail: CREDIT_RULES.map((r) => `${r.condition}: ${r.award}`).join(" · "),
    status: "active",
  },
  {
    id: "multiplayer",
    title: "Multiplayer match placements",
    description: CREDITS_MULTIPLAYER_EXPLANATION,
    detail: "1st place: +5 credits · 2nd: +3 · 3rd: +2 (applied at settlement).",
    status: "active",
  },
  {
    id: "quizzes",
    title: "Eligible solo quizzes",
    description:
      "Some quiz sets include a credit component. When you submit a signed-in attempt, the server grades your run and may award credits based on the set configuration and your score.",
    detail: "Amounts vary by quiz; check your result screen and credit history after submission.",
    status: "active",
  },
  {
    id: "membership",
    title: "Membership credit grants",
    description:
      "Paid GVRZE plans can include a monthly credit grant that posts to your wallet (see Membership & Pricing).",
    status: "active",
  },
  {
    id: "daily",
    title: "Daily or weekly challenges",
    description: "These objectives are separate from standard gameplay credits when unavailable.",
    status: "unavailable",
  },
  {
    id: "events",
    title: "Seasonal or promotional credit drops",
    description: "Not advertised as a standing earn path until an event is live in the product.",
    status: "unavailable",
  },
] as const;

export const CREDITS_USAGE_POINTS = [
  {
    id: "gstore-hybrid",
    title: "Eligible Gstore products",
    description:
      "Select physical items with dual pricing can be purchased with INR or GVRZE Credits at checkout.",
  },
  {
    id: "rewards",
    title: "Gstore rewards catalogue",
    description: "Spend credits on digital and member rewards when a listing is available.",
  },
] as const;

export const CREDITS_FAIR_PLAY = [
  "Credits must be earned through legitimate gameplay and membership entitlements.",
  "Manipulating scores, abusing disconnects, or exploiting bugs to farm rewards is prohibited.",
  "Duplicate settlement for the same match is blocked server-side where idempotency keys apply.",
] as const;

export type CreditsFaqItem = { id: string; question: string; answer: string };

export const CREDITS_FAQ: readonly CreditsFaqItem[] = [
  {
    id: "what",
    question: "What are GVRZE Credits?",
    answer:
      "GVRZE Credits are your in-platform wallet balance. You earn them from competitive play and membership grants, then spend them on eligible Gstore products and rewards.",
  },
  {
    id: "how-earn",
    question: "How can I earn credits?",
    answer: `PvP wins follow the monthly duel table (${CREDIT_RULES[0]?.award ?? "+5"} for a first win vs a new opponent this month, ${CREDIT_RULES[1]?.award ?? "+1"} for rematches). Multiplayer podiums pay +5 / +3 / +2 for 1st / 2nd / 3rd when results settle. Some solo quizzes and paid plans can add credits too — see your credit history for exact amounts.`,
  },
  {
    id: "expire",
    question: "Do credits expire?",
    answer: CREDIT_EXPIRY_NOTE,
  },
] as const;