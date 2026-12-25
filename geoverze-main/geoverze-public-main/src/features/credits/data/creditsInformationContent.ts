/**
 * Credits information page copy — derived from live progression/Gstore rules.
 * Amounts and policies must match CREDIT_RULES, ledger entry types, and checkout behaviour.
 */

import { CREDIT_EXPIRY_NOTE, CREDIT_RULES } from "../../progression/data/credits.ts";

export const CREDITS_PAGE_TAGLINE = "Play. Earn. Unlock more." as const;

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
    description:
      "Finish in the top three when a multiplayer room completes and results settle on the server.",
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
    description: "These objectives award XP in the current engine — not gameplay credits.",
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
      "Select physical items with dual pricing can be purchased with INR or GVRZE Credits at checkout. The credit price is shown on the product and verified again on the server.",
  },
  {
    id: "rewards",
    title: "Gstore rewards catalogue",
    description:
      "Spend credits on digital and member rewards listed in Gstore when a listing is available and your balance is sufficient.",
  },
  {
    id: "not-cash",
    title: "Not withdrawable",
    description:
      "Credits are platform balance only. They cannot be exchanged for cash or transferred to another person.",
  },
] as const;

export const CREDITS_FAIR_PLAY = [
  "Credits must be earned through legitimate gameplay and membership entitlements.",
  "Manipulating scores, abusing disconnects, or exploiting bugs to farm rewards is prohibited.",
  "Duplicate settlement for the same match is blocked server-side where idempotency keys apply.",
  "Suspicious activity may be reviewed; invalid sessions may not receive rewards.",
  "Platform reward and membership terms apply alongside this guide.",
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
    id: "when",
    question: "When will my credits appear?",
    answer:
      "After the server confirms your attempt or match settlement. PvP and multiplayer credits post when the room is graded; Gstore spends and membership grants appear as ledger entries tied to those actions.",
  },
  {
    id: "multiplayer",
    question: "Can I earn credits by playing multiplayer?",
    answer:
      "Yes, when you place 1st, 2nd, or 3rd in a completed multiplayer match. Lower placements do not receive placement credits from the current settlement rules.",
  },
  {
    id: "gstore",
    question: "Can I use credits in Gstore?",
    answer:
      "Yes, on products that show both an INR price and a credit price. Choose Credits as the payment method before checkout; your balance is verified on the server before the order is placed.",
  },
  {
    id: "expire",
    question: "Do credits expire?",
    answer: CREDIT_EXPIRY_NOTE,
  },
  {
    id: "disconnect",
    question: "What happens if I disconnect during a game?",
    answer:
      "Credits are awarded only when a match or quiz attempt completes under the server rules. Disconnecting or leaving before settlement may forfeit placement or victory rewards for that session. Reconnect when possible and finish the run to qualify.",
  },
  {
    id: "balance",
    question: "Where can I check my current credit balance?",
    answer:
      "Signed-in players see their wallet on this page, in the dashboard progression summary, and on the full credit history ledger under Ggaming → Credit history.",
  },
] as const;