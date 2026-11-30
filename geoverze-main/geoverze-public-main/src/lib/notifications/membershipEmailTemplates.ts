/**
 * Data-driven GVRZE membership email templates.
 * Visual language matches Gstore order confirmation: white card, black type,
 * light-blue canvas, GVRZE wordmark, single primary CTA.
 */

import { escapeHtmlForEmail } from "./commerceHtml.ts";
import type { MembershipEmailKind } from "./membershipEmailEvents.ts";

export type MembershipEmailPayload = {
  kind: MembershipEmailKind;
  customerName: string;
  planName: string;
  planTier: string;
  billingInterval: string;
  amountLabel: string;
  currency: string;
  paymentId: string | null;
  subscriptionId: string;
  activationDate: string | null;
  paymentDate: string | null;
  billingPeriod: string | null;
  nextBillingDate: string | null;
  subscriptionStatus: string;
  benefits: string[];
  dashboardUrl: string;
  billingUrl: string;
  effectiveCancelDate?: string | null;
  remainingAccessUntil?: string | null;
  failureDetail?: string | null;
};

export type RenderedMembershipEmail = {
  subject: string;
  heading: string;
  message: string;
  html: string;
  text: string;
  ctaLabel: string;
  ctaUrl: string;
};

const PLAN_BENEFITS: Record<string, string[]> = {
  basic: [
    "Monthly quiz access with a steady credit grant",
    "Limited GVRZE Library access",
    "3% off Gstore purchases",
    "Global leaderboard and daily streaks",
  ],
  pro: [
    "Full GVRZE Library access",
    "PvP duels and multiplayer rooms",
    "All atlases and question packs",
    "10% off Gstore purchases",
    "Member-only challenges",
  ],
  advance: [
    "Everything in Pro",
    "Creator Studio and publishing",
    "Creator analytics and earnings",
    "Priority content review",
    "Early access to AI features",
  ],
};

export function membershipPlanDisplayName(tier: string): string {
  const key = tier.trim().toLowerCase();
  if (key === "basic") return "Basic";
  if (key === "pro") return "Pro";
  if (key === "advance") return "Advance";
  if (key === "explorer") return "Explorer";
  return tier;
}

export function membershipBillingLabel(interval: string): string {
  const value = interval.trim().toLowerCase();
  if (value === "annual" || value === "yearly") return "Annual";
  return "Monthly";
}

export function membershipBenefitsForTier(tier: string): string[] {
  return PLAN_BENEFITS[tier.trim().toLowerCase()] ?? [];
}

export function formatMembershipCharge(
  amountMinor: number | null | undefined,
  currency: string | null | undefined,
): string {
  if (amountMinor == null || !Number.isFinite(amountMinor) || amountMinor < 0) {
    return "See invoice";
  }
  const code = (currency ?? "INR").toUpperCase();
  const major = amountMinor / 100;
  if (code === "INR") {
    return `₹${major.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${major.toFixed(2)} ${code}`;
  }
}

function copyFor(kind: MembershipEmailKind): {
  subject: string;
  heading: string;
  message: string;
  ctaLabel: string;
} {
  switch (kind) {
    case "membership_activation":
      return {
        subject: "Your GVRZE Membership is Confirmed!",
        heading: "Welcome to GVRZE!",
        message: "Your membership is now active. Your next exploration starts here.",
        ctaLabel: "EXPLORE GVRZE",
      };
    case "membership_renewal":
      return {
        subject: "Your GVRZE membership renewal is confirmed",
        heading: "Payment received",
        message: "Your recurring membership payment was successful. Access continues as planned.",
        ctaLabel: "EXPLORE GVRZE",
      };
    case "membership_upgrade":
      return {
        subject: "Your GVRZE membership upgrade is confirmed",
        heading: "You’re upgraded",
        message: "Your new membership is active. The amount below is what was actually charged, including any proration.",
        ctaLabel: "EXPLORE GVRZE",
      };
    case "membership_payment_failed":
      return {
        subject: "GVRZE membership payment unsuccessful",
        heading: "We couldn’t complete this payment",
        message: "No membership charge was taken for this attempt. Retry from your billing settings when you’re ready.",
        ctaLabel: "RETRY PAYMENT",
      };
    case "membership_cancelled":
      return {
        subject: "Your GVRZE membership cancellation is confirmed",
        heading: "Membership cancellation confirmed",
        message: "Your cancellation is on file. You keep access until the date below.",
        ctaLabel: "MANAGE MEMBERSHIP",
      };
  }
}

function rowsFor(payload: MembershipEmailPayload): Array<[string, string]> {
  const planLine = `${payload.planName} · ${membershipBillingLabel(payload.billingInterval)}`;
  if (payload.kind === "membership_payment_failed") {
    return [
      ["Plan", planLine],
      ["Amount attempted", payload.amountLabel],
      ["Payment reference", payload.paymentId ?? "—"],
      ["What happened", payload.failureDetail || "The payment provider did not capture this charge."],
    ];
  }
  if (payload.kind === "membership_cancelled") {
    return [
      ["Plan", planLine],
      ["Status", payload.subscriptionStatus || "cancelled"],
      ["Effective cancellation", payload.effectiveCancelDate ?? "—"],
      ["Access remains until", payload.remainingAccessUntil ?? payload.effectiveCancelDate ?? "—"],
    ];
  }
  const rows: Array<[string, string]> = [
    ["Member", payload.customerName],
    ["Membership", planLine],
    ["Amount paid", `${payload.amountLabel} ${payload.currency}`.trim()],
    ["Payment ID", payload.paymentId ?? "—"],
    ["Subscription ID", payload.subscriptionId],
  ];
  if (payload.kind === "membership_activation" && payload.activationDate) {
    rows.push(["Activated", payload.activationDate]);
  }
  if (payload.kind === "membership_renewal") {
    if (payload.paymentDate) rows.push(["Payment date", payload.paymentDate]);
    if (payload.billingPeriod) rows.push(["Billing period", payload.billingPeriod]);
    rows.push(["Status", payload.subscriptionStatus || "active"]);
  }
  if (payload.nextBillingDate) {
    rows.push(["Next billing date", payload.nextBillingDate]);
  }
  return rows;
}

function textBody(payload: MembershipEmailPayload, copy: ReturnType<typeof copyFor>, ctaUrl: string): string {
  const lines = [
    copy.heading,
    copy.message,
    "",
    ...rowsFor(payload).map(([label, value]) => `${label}: ${value}`),
  ];
  if (payload.kind !== "membership_payment_failed" && payload.kind !== "membership_cancelled" && payload.benefits.length) {
    lines.push("", "Included with your plan:");
    for (const benefit of payload.benefits) lines.push(`- ${benefit}`);
  }
  lines.push("", `${copy.ctaLabel}: ${ctaUrl}`);
  return lines.join("\n");
}

function htmlBody(payload: MembershipEmailPayload, copy: ReturnType<typeof copyFor>, ctaUrl: string): string {
  const rowHtml = rowsFor(payload)
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 0;color:#5a6a7a;font-size:13px;width:42%;">${escapeHtmlForEmail(label)}</td>
          <td style="padding:8px 0;color:#111111;font-size:13px;font-weight:600;">${escapeHtmlForEmail(value)}</td>
        </tr>`,
    )
    .join("");

  const benefitsHtml =
    payload.kind === "membership_payment_failed" || payload.kind === "membership_cancelled" || payload.benefits.length === 0
      ? ""
      : `
        <p style="margin:24px 0 8px;color:#111111;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Membership benefits</p>
        <ul style="margin:0;padding:0 0 0 18px;color:#222222;font-size:14px;line-height:1.6;">
          ${payload.benefits.map((item) => `<li style="margin:0 0 4px;">${escapeHtmlForEmail(item)}</li>`).join("")}
        </ul>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${escapeHtmlForEmail(copy.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#eef5fb;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef5fb;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid #d7e6f3;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 12px;background:#f7fbff;">
              <p style="margin:0;font-size:20px;letter-spacing:0.28em;font-weight:800;color:#111111;">GVRZE</p>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 32px 8px;">
              <h1 style="margin:0;font-size:26px;line-height:1.25;color:#111111;">${escapeHtmlForEmail(copy.heading)}</h1>
              <p style="margin:12px 0 0;font-size:15px;line-height:1.55;color:#222222;">${escapeHtmlForEmail(copy.message)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 32px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #d7e6f3;border-bottom:1px solid #d7e6f3;">
                ${rowHtml}
              </table>
              ${benefitsHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px 36px;" align="center">
              <a href="${escapeHtmlForEmail(ctaUrl)}" style="display:inline-block;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;font-weight:800;letter-spacing:0.12em;padding:14px 28px;border-radius:999px;">${escapeHtmlForEmail(copy.ctaLabel)}</a>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0;font-size:11px;color:#6b7c8d;">GVRZE membership receipt · This is not a request for payment.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderMembershipEmail(payload: MembershipEmailPayload): RenderedMembershipEmail {
  const copy = copyFor(payload.kind);
  const ctaUrl =
    payload.kind === "membership_payment_failed" || payload.kind === "membership_cancelled"
      ? payload.billingUrl
      : payload.dashboardUrl;
  return {
    subject: copy.subject,
    heading: copy.heading,
    message: copy.message,
    html: htmlBody(payload, copy, ctaUrl),
    text: textBody(payload, copy, ctaUrl),
    ctaLabel: copy.ctaLabel,
    ctaUrl,
  };
}
