/**
 * Single entry point for server-side membership billing reconciliation (all flows).
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  reconcileAllPendingMembershipsForUser,
  type ReconcilePendingSummary,
} from "./membershipRazorpayReconcile.server";
import {
  reconcileAllPendingUpgradesForUser,
  type ReconcilePendingUpgradeSummary,
} from "./membershipRazorpayUpgradeActivate.server";

export type MembershipBillingReconcileResult = {
  memberships: ReconcilePendingSummary[];
  upgrades: ReconcilePendingUpgradeSummary[];
};

/** Reconcile pending Razorpay membership checkouts and Basic→Pro upgrades for the signed-in user. */
export async function reconcileAllMembershipBillingForUser(
  userClient: SupabaseClient,
): Promise<MembershipBillingReconcileResult> {
  const [memberships, upgrades] = await Promise.all([
    reconcileAllPendingMembershipsForUser(userClient),
    reconcileAllPendingUpgradesForUser(userClient),
  ]);
  return { memberships, upgrades };
}