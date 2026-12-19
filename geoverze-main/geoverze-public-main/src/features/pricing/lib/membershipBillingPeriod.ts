/** Mirrors `membership_billing_period_end` (Postgres interval month/year from anchor). */

export const MEMBERSHIP_BILLING_TIMEZONE = "Asia/Kolkata";

export function addMembershipBillingPeriodEnd(
  periodStart: Date,
  billingInterval: "monthly" | "annual",
): Date {
  const end = new Date(periodStart.getTime());
  if (billingInterval === "annual") {
    end.setUTCFullYear(end.getUTCFullYear() + 1);
    return end;
  }
  end.setUTCMonth(end.getUTCMonth() + 1);
  return end;
}

export function formatMembershipBillingDateLabel(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: MEMBERSHIP_BILLING_TIMEZONE,
  });
}