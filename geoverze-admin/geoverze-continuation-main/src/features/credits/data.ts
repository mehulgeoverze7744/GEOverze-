import type { CreditRule, CreditTransaction } from "@/features/credits/types";

export interface CreditSummary {
  issued: number;
  redeemed: number;
  outstanding: number;
  transactions: number;
  activeRules: number;
}

export function summarizeCredits(list: CreditTransaction[], rules: CreditRule[] = []): CreditSummary {
  const issued = list
    .filter((item) => item.direction !== "redeemed")
    .reduce((sum, item) => sum + item.amount, 0);
  const redeemed = list
    .filter((item) => item.direction === "redeemed")
    .reduce((sum, item) => sum + item.amount, 0);
  return {
    issued,
    redeemed,
    outstanding: Math.max(0, issued - redeemed),
    transactions: list.length,
    activeRules: rules.filter((rule) => rule.enabled).length,
  };
}
