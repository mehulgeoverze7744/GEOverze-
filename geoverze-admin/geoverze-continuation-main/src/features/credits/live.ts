import type { CreditReason, CreditTransaction } from "@/features/credits/types";
import { fetchCreditLedger } from "@/features/commerce/api";
import { fetchUsers } from "@/features/users/api";

function directionFor(amount: number, entryType: string): CreditTransaction["direction"] {
  if (entryType === "admin_adjustment") return "adjusted";
  return amount < 0 ? "redeemed" : "issued";
}

function reasonFor(entryType: string, metadataReason: string | undefined): CreditReason {
  if (metadataReason && isCreditReason(metadataReason)) return metadataReason;
  if (entryType.includes("quiz")) return "Quiz completion";
  if (entryType.includes("streak")) return "Daily streak";
  if (entryType.includes("membership") || entryType.includes("subscription")) return "Subscription grant";
  if (entryType.includes("store") || entryType.includes("order")) return "Store purchase";
  if (entryType.includes("reward") || entryType.includes("redeem")) return "Reward redemption";
  if (entryType.includes("refund")) return "Refund";
  return "Manual adjustment";
}

function isCreditReason(value: string): value is CreditReason {
  return [
    "Quiz completion",
    "Daily streak",
    "Referral bonus",
    "Store purchase",
    "Reward redemption",
    "Subscription grant",
    "Manual adjustment",
    "Refund",
    "Fraud clawback",
  ].includes(value);
}

export async function fetchCreditTransactions(): Promise<CreditTransaction[]> {
  const [rows, users] = await Promise.all([fetchCreditLedger(), fetchUsers()]);
  const names = new Map(users.map((user) => [user.id, user.displayName || user.email || user.id]));
  return rows.map((row) => {
    const metadata = (row.metadata ?? {}) as { reason?: string; actor_id?: string };
    return {
      id: row.id,
      userId: row.user_id,
      user: names.get(row.user_id) ?? row.user_id,
      direction: directionFor(row.amount, row.entry_type),
      amount: Math.abs(row.amount),
      balanceAfter: 0,
      reason: reasonFor(row.entry_type, metadata.reason),
      reference: row.reference_type ?? row.entry_type,
      actor: metadata.actor_id ?? "system",
      createdAt: row.created_at,
    };
  });
}
