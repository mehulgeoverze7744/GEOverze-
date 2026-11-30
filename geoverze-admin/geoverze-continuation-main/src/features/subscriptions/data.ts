import type { Subscriber } from "@/features/subscriptions/types";

export interface SubscriptionSummary {
  activeSubscribers: number;
  mrr: number;
  arr: number;
  seats: number;
  churnRate: number;
}

export function summarizeSubscriptions(list: Subscriber[]): SubscriptionSummary {
  const active = list.filter((sub) => sub.status === "active" || sub.status === "trialing");
  const mrr = Math.round(active.reduce((sum, sub) => sum + sub.mrr, 0));
  const cancelled = list.filter((sub) => sub.status === "cancelled").length;
  return {
    activeSubscribers: active.length,
    mrr,
    arr: mrr * 12,
    seats: active.reduce((sum, sub) => sum + sub.seats, 0),
    churnRate: Math.round((cancelled / Math.max(1, list.length)) * 1000) / 10,
  };
}
