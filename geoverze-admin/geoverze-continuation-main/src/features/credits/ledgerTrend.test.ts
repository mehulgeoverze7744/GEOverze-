import { describe, expect, it } from "vitest";

import type { CreditTransaction } from "@/features/credits/types";

import { creditMonthlyTrend } from "./ledgerTrend";

function tx(
  partial: Pick<CreditTransaction, "direction" | "amount" | "createdAt">,
): CreditTransaction {
  return {
    id: partial.createdAt,
    userId: "u1",
    user: "Ada",
    balanceAfter: 0,
    reason: "Manual adjustment",
    reference: "ledger",
    actor: "system",
    ...partial,
  };
}

describe("creditMonthlyTrend", () => {
  it("buckets issued and redeemed amounts by UTC month", () => {
    const now = new Date("2026-11-15T00:00:00.000Z");
    const trend = creditMonthlyTrend(
      [
        tx({ direction: "issued", amount: 100, createdAt: "2026-11-01T00:00:00.000Z" }),
        tx({ direction: "issued", amount: 50, createdAt: "2026-11-20T00:00:00.000Z" }),
        tx({ direction: "redeemed", amount: 40, createdAt: "2026-10-12T00:00:00.000Z" }),
      ],
      3,
      now,
    );
    expect(trend.issued.at(-1)).toBe(150);
    expect(trend.redeemed.at(-2)).toBe(40);
  });
});
