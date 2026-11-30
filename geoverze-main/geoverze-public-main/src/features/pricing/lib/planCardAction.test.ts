import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PricingPlan } from "../data/plans.ts";
import { resolvePlanCardLinkAction } from "./planCardAction.ts";

const basePlan = (id: PricingPlan["id"], partial: Partial<PricingPlan> = {}): PricingPlan =>
  ({
    id,
    name: id,
    cta: "Subscribe",
    featured: id === "pro",
    prices: {
      monthly: { amount: "₹0", cadence: "/mo" },
      annual: { amount: "₹0", cadence: "/yr" },
    },
    positioning: "",
    summary: "",
    features: [],
    ...partial,
  }) as PricingPlan;

describe("resolvePlanCardLinkAction", () => {
  it("routes Explorer by auth state", () => {
    assert.equal(resolvePlanCardLinkAction({ plan: basePlan("explorer"), cycle: "monthly", signedIn: true })?.to, "/");
    assert.equal(
      resolvePlanCardLinkAction({ plan: basePlan("explorer"), cycle: "monthly", signedIn: false })?.to,
      "/auth/signup",
    );
  });

  it("routes paid tiers to checkout with billing cycle", () => {
    const basic = resolvePlanCardLinkAction({
      plan: basePlan("basic"),
      cycle: "annual",
      signedIn: true,
    });
    assert.equal(basic?.to, "/pricing/checkout");
    assert.deepEqual(basic?.search, { plan: "basic", cycle: "annual" });

    const pro = resolvePlanCardLinkAction({ plan: basePlan("pro"), cycle: "monthly", signedIn: true });
    assert.equal(pro?.buttonVariant, "primary");
  });

  it("locks Advance", () => {
    assert.equal(
      resolvePlanCardLinkAction({ plan: basePlan("advance"), cycle: "monthly", signedIn: true }),
      null,
    );
  });
});