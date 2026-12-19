/**
 * One-off: verify captured Razorpay upgrade order payment and confirm via service role.
 *
 * usage: node scripts/reconcile-one-upgrade.mjs <upgrade_billing_payment_uuid> [pay_id]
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

const upgradePaymentId = process.argv[2];
let payId = process.argv[3]?.trim() ?? "";
if (!upgradePaymentId) {
  console.error("usage: node scripts/reconcile-one-upgrade.mjs <upgrade_billing_uuid> [pay_id]");
  process.exit(1);
}

const url = env("SUPABASE_URL") || env("VITE_SUPABASE_URL");
const service = env("SUPABASE_SERVICE_ROLE_KEY");
const key = env("RAZORPAY_KEY_ID") || env("VITE_RAZORPAY_KEY_ID");
const secret = env("RAZORPAY_KEY_SECRET");

if (!url || !service || !key || !secret) {
  console.log(JSON.stringify({ ok: false, reason: "missing_credentials" }));
  process.exit(1);
}

const sb = createClient(url, service, { auth: { persistSession: false } });
const auth = Buffer.from(`${key}:${secret}`).toString("base64");
const rzpHeaders = { Authorization: `Basic ${auth}` };

async function rzpGet(path) {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, { headers: rzpHeaders });
  const body = await res.json();
  return { ok: res.ok, status: res.status, body };
}

const { data: billing, error: billErr } = await sb
  .from("billing_payments")
  .select(
    "id, user_id, subscription_id, status, charge_amount_minor, charge_currency, provider_subscription_id, metadata",
  )
  .eq("id", upgradePaymentId)
  .single();

if (billErr || !billing) {
  console.log(JSON.stringify({ ok: false, reason: "billing_not_found", error: billErr?.message }));
  process.exit(1);
}
if (billing.metadata?.payment_type !== "upgrade") {
  console.log(JSON.stringify({ ok: false, reason: "not_upgrade_payment" }));
  process.exit(1);
}

const orderId = billing.provider_subscription_id ?? "";
if (!orderId.startsWith("order_")) {
  console.log(JSON.stringify({ ok: false, reason: "missing_order_id" }));
  process.exit(1);
}

const expectedMinor = Number(billing.charge_amount_minor ?? 0);

if (!payId.startsWith("pay_")) {
  const list = await rzpGet(`/orders/${encodeURIComponent(orderId)}/payments`);
  if (!list.ok) {
    console.log(
      JSON.stringify({ ok: false, reason: "razorpay_list_failed", http: list.status, error: list.body?.error }),
    );
    process.exit(1);
  }
  const items = list.body?.items ?? [];
  const captured = items.filter((p) => p.status === "captured" || p.captured === true);
  const exact = captured.find((p) => p.amount === expectedMinor);
  const picked = exact ?? captured[0];
  if (!picked?.id) {
    console.log(JSON.stringify({ ok: false, reason: "no_captured_payment", orderId }));
    process.exit(1);
  }
  payId = picked.id;
}

const pay = await rzpGet(`/payments/${encodeURIComponent(payId)}`);
if (!pay.ok) {
  console.log(JSON.stringify({ ok: false, reason: "fetch_payment_failed", http: pay.status }));
  process.exit(1);
}
const payment = pay.body;
if (payment.order_id !== orderId) {
  console.log(JSON.stringify({ ok: false, reason: "order_mismatch" }));
  process.exit(1);
}
if (!(payment.status === "captured" || payment.captured)) {
  console.log(JSON.stringify({ ok: false, reason: "not_captured", status: payment.status }));
  process.exit(1);
}
if (expectedMinor > 0 && payment.amount !== expectedMinor) {
  console.log(JSON.stringify({ ok: false, reason: "amount_mismatch", expectedMinor, actual: payment.amount }));
  process.exit(1);
}

const captureAt =
  typeof payment.created_at === "number" && payment.created_at > 0
    ? new Date(payment.created_at * 1000).toISOString()
    : null;

if (billing.status === "succeeded") {
  const { data: heal } = await sb.rpc("ensure_razorpay_upgrade_billing_period_for_payment", {
    p_user_id: billing.user_id,
    p_upgrade_payment_id: upgradePaymentId,
  });
  console.log(JSON.stringify({ ok: true, idempotent: true, payId, period_heal: heal }));
  process.exit(0);
}

const { data: confirm, error: confirmErr } = await sb.rpc("confirm_razorpay_upgrade_for_user", {
  p_user_id: billing.user_id,
  p_upgrade_payment_id: upgradePaymentId,
  p_provider_payment_id: payId,
  p_capture_at: captureAt,
});

const { data: sub2 } = await sb
  .from("user_subscriptions")
  .select("plan_tier, status")
  .eq("id", billing.subscription_id)
  .maybeSingle();

console.log(
  JSON.stringify({
    ok: !confirmErr && confirm?.success === true,
    payId,
    razorpay: { amount: payment.amount, currency: payment.currency, status: payment.status },
    confirm,
    confirmErr: confirmErr?.message ?? null,
    subAfter: sub2,
    upgradeMeta: {
      from: billing.metadata?.from_plan_tier,
      to: billing.metadata?.to_plan_tier,
      upgrade_rupees: billing.metadata?.upgrade_rupees,
    },
  }),
);