import type { CreditTransaction } from "@/features/credits/types";

export type MonthlyCreditTrend = {
  labels: string[];
  issued: number[];
  redeemed: number[];
};

function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

function lastMonthKeys(count: number, now = new Date()): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

export function creditMonthlyTrend(
  rows: CreditTransaction[],
  months = 12,
  now = new Date(),
): MonthlyCreditTrend {
  const keys = lastMonthKeys(months, now);
  const issued = keys.map(() => 0);
  const redeemed = keys.map(() => 0);
  for (const row of rows) {
    const idx = keys.indexOf(monthKey(row.createdAt));
    if (idx < 0) continue;
    if (row.direction === "redeemed") redeemed[idx] = (redeemed[idx] ?? 0) + row.amount;
    else issued[idx] = (issued[idx] ?? 0) + row.amount;
  }
  const labels = keys.map((key) => {
    const [year, month] = key.split("-");
    return new Date(Date.UTC(Number(year), Number(month) - 1, 1)).toLocaleString("en-IN", {
      month: "short",
      timeZone: "UTC",
    });
  });
  return { labels, issued, redeemed };
}

export function normalizeSeries(values: number[]): number[] {
  const max = Math.max(1, ...values);
  return values.map((value) => Math.round((value / max) * 100));
}
