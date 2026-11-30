import assert from "node:assert/strict";
import test from "node:test";

import {
  formatMembershipCharge,
  membershipBillingLabel,
  membershipPlanDisplayName,
  renderMembershipEmail,
  type MembershipEmailPayload,
} from "./membershipEmailTemplates.ts";

function payload(partial: Partial<MembershipEmailPayload>): MembershipEmailPayload {
  return {
    kind: "membership_activation",
    customerName: "Ada",
    planName: "Basic",
    planTier: "basic",
    billingInterval: "monthly",
    amountLabel: "₹199",
    currency: "INR",
    paymentId: "pay_123",
    subscriptionId: "sub-1",
    activationDate: "1 Dec 2026",
    paymentDate: "1 Dec 2026",
    billingPeriod: "1 Dec 2026 – 1 Jan 2027",
    nextBillingDate: "1 Jan 2027",
    subscriptionStatus: "active",
    benefits: ["Limited GVRZE Library access"],
    dashboardUrl: "https://gvrze.com/dashboard",
    billingUrl: "https://gvrze.com/billing",
    ...partial,
  };
}

test("activation email matches the confirmed membership copy", () => {
  const rendered = renderMembershipEmail(payload({}));
  assert.equal(rendered.subject, "Your GVRZE Membership is Confirmed!");
  assert.equal(rendered.heading, "Welcome to GVRZE!");
  assert.match(rendered.message, /membership is now active/i);
  assert.match(rendered.html, /EXPLORE GVRZE/);
  assert.match(rendered.html, /GVRZE/);
  assert.match(rendered.html, /Ada/);
  assert.match(rendered.html, /Basic/);
  assert.match(rendered.html, /pay_123/);
  assert.match(rendered.text, /Amount paid/);
});

test("annual billing is labelled in the membership summary", () => {
  assert.equal(membershipBillingLabel("annual"), "Annual");
  assert.equal(membershipPlanDisplayName("pro"), "Pro");
  const rendered = renderMembershipEmail(
    payload({ planName: "Pro", planTier: "pro", billingInterval: "annual", amountLabel: "₹1,990" }),
  );
  assert.match(rendered.html, /Pro · Annual/);
});

test("upgrade email uses the actual charged amount and not a second welcome", () => {
  const rendered = renderMembershipEmail(
    payload({
      kind: "membership_upgrade",
      planName: "Pro",
      planTier: "pro",
      amountLabel: "₹120.50",
    }),
  );
  assert.match(rendered.subject, /upgrade/i);
  assert.match(rendered.html, /₹120.50/);
  assert.doesNotMatch(rendered.heading, /Welcome to GVRZE/);
});

test("payment failure email never looks like a confirmation", () => {
  const rendered = renderMembershipEmail(
    payload({
      kind: "membership_payment_failed",
      failureDetail: "Insufficient funds",
    }),
  );
  assert.match(rendered.subject, /unsuccessful/i);
  assert.match(rendered.html, /Insufficient funds/);
  assert.doesNotMatch(rendered.html, /EXPLORE GVRZE/);
  assert.match(rendered.html, /RETRY PAYMENT/);
});

test("cancellation email includes remaining access", () => {
  const rendered = renderMembershipEmail(
    payload({
      kind: "membership_cancelled",
      effectiveCancelDate: "1 Jan 2027",
      remainingAccessUntil: "1 Jan 2027",
      subscriptionStatus: "active",
    }),
  );
  assert.match(rendered.html, /1 Jan 2027/);
  assert.match(rendered.subject, /cancellation/i);
});

test("charges are formatted from verified minor units", () => {
  assert.equal(formatMembershipCharge(19900, "INR"), "₹199");
  assert.equal(formatMembershipCharge(null, "INR"), "See invoice");
});
