/**
 * Read-only dry run: list Pro upgrades missing billing period reset.
 * usage: node scripts/dry-run-upgrade-period-backfill.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

function env(name) {
  let v = process.env[name] ?? "";
  if (v) return v.replace(/^["']|["']$/g, "");
  try {
    const raw = readFileSync(".env.local", "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq < 0) continue;
      if (t.slice(0, eq).trim() === name) {
        return t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    /* ignore */
  }
  return "";
}

const url = env("SUPABASE_URL") || env("VITE_SUPABASE_URL");
const service = env("SUPABASE_SERVICE_ROLE_KEY");
if (!url || !service) {
  console.log(JSON.stringify({ ok: false, reason: "missing_credentials" }));
  process.exit(1);
}

const sb = createClient(url, service, { auth: { persistSession: false } });

const { data: rows, error } = await sb.rpc("heal_missing_upgrade_billing_periods_for_user", {
  p_user_id: "00000000-0000-0000-0000-000000000000",
});

if (error?.message?.includes("heal")) {
  // heal with invalid user returns empty - use SQL via raw query not available; list via table scan
}

const { data: payments, error: payErr } = await sb
  .from("billing_payments")
  .select(
    "id, user_id, subscription_id, paid_at, charge_amount_minor, provider_payment_id, metadata, status",
  )
  .eq("status", "succeeded")
  .eq("metadata->>payment_type", "upgrade")
  .order("paid_at", { ascending: false });

if (payErr) {
  console.log(JSON.stringify({ ok: false, error: payErr.message }));
  process.exit(1);
}

const report = [];
for (const bp of payments ?? []) {
  if (bp.metadata?.to_plan_tier !== "pro" || !bp.paid_at) continue;
  const { data: sub } = await sb
    .from("user_subscriptions")
    .select(
      "id, plan_tier, status, started_at, current_period_start, current_period_end, next_billing_at, metadata",
    )
    .eq("id", bp.subscription_id)
    .maybeSingle();
  if (!sub) {
    report.push({ upgrade_payment_id: bp.id, audit_reason: "exclude: subscription missing" });
    continue;
  }
  const periodKey = sub.metadata?.upgrade_period_payment_id ?? null;
  const interval = bp.metadata?.billing_interval ?? "monthly";
  const eligible =
    sub.plan_tier === "pro" &&
    ["active", "trialing", "past_due"].includes(sub.status) &&
    periodKey !== bp.id;
  report.push({
    user_id: bp.user_id,
    subscription_id: bp.subscription_id,
    upgrade_payment_id: bp.id,
    provider_payment_id: bp.provider_payment_id,
    capture_at: bp.paid_at,
    charge_amount_minor: bp.charge_amount_minor,
    current_period_start: sub.current_period_start,
    current_period_end: sub.current_period_end,
    proposed_period_start: bp.paid_at,
    upgrade_period_payment_id: periodKey,
    audit_reason: eligible ? "eligible: period reset missing" : "exclude: already reset or ineligible",
    from_tier: bp.metadata?.from_plan_tier,
    to_tier: bp.metadata?.to_plan_tier,
  });
}

console.log(JSON.stringify({ ok: true, rows: report }, null, 2));