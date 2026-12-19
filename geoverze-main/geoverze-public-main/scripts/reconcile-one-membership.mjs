/**
 * One-off: fetch captured payment for a pending membership order via Razorpay API,
 * verify amount/order, then confirm via confirm_razorpay_subscription_for_user (service role).
 *
 * usage:
 *   node scripts/reconcile-one-membership.mjs <internal_sub_uuid> [pay_id]
 *
 * If pay_id is omitted, loads payments for the subscription's order_* id.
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

const subscriptionId = process.argv[2];
let payId = process.argv[3]?.trim() ?? "";
if (!subscriptionId) {
  console.error("usage: node scripts/reconcile-one-membership.mjs <sub_uuid> [pay_id]");
  process.exit(1);
}

const url = env("SUPABASE_URL") || env("VITE_SUPABASE_URL");
const service = env("SUPABASE_SERVICE_ROLE_KEY");
const key = env("RAZORPAY_KEY_ID") || env("VITE_RAZORPAY_KEY_ID");
const secret = env("RAZORPAY_KEY_SECRET");

if (!url || !service) {
  console.log(JSON.stringify({ ok: false, reason: "missing_supabase_service" }));
  process.exit(1);
}
if (!key || !secret) {
  console.log(JSON.stringify({ ok: false, reason: "missing_razorpay_credentials" }));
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

const { data: sub, error: subErr } = await sb
  .from("user_subscriptions")
  .select("id, user_id, status, provider_subscription_id, plan_tier")
  .eq("id", subscriptionId)
  .single();
if (subErr || !sub) {
  console.log(JSON.stringify({ ok: false, reason: "sub_not_found", error: subErr?.message }));
  process.exit(1);
}

const orderId = sub.provider_subscription_id ?? "";
if (!orderId.startsWith("order_")) {
  console.log(JSON.stringify({ ok: false, reason: "not_order_checkout", provider: orderId }));
  process.exit(1);
}

const { data: billing } = await sb
  .from("billing_payments")
  .select("charge_amount_minor, charge_currency, status")
  .eq("subscription_id", subscriptionId)
  .order("created_at", { ascending: false })
  .limit(1)
  .maybeSingle();

const expectedMinor = Number(billing?.charge_amount_minor ?? 0);

if (!payId.startsWith("pay_")) {
  const list = await rzpGet(`/orders/${encodeURIComponent(orderId)}/payments`);
  if (!list.ok) {
    console.log(
      JSON.stringify({
        ok: false,
        reason: "razorpay_list_payments_failed",
        http: list.status,
        error: list.body?.error,
        keyPrefix: key.slice(0, 12),
        secretLen: secret.length,
      }),
    );
    process.exit(1);
  }
  const items = list.body?.items ?? [];
  const captured = items.filter((p) => p.status === "captured" || p.captured === true);
  const exact = captured.find((p) => p.amount === expectedMinor);
  const picked = exact ?? captured[0];
  if (!picked?.id) {
    console.log(
      JSON.stringify({
        ok: false,
        reason: "no_captured_payment_on_order",
        orderId,
        payments: items.map((p) => ({ id: p.id, status: p.status, amount: p.amount })),
      }),
    );
    process.exit(1);
  }
  payId = picked.id;
}

const pay = await rzpGet(`/payments/${encodeURIComponent(payId)}`);
if (!pay.ok) {
  console.log(
    JSON.stringify({
      ok: false,
      reason: "razorpay_fetch_payment_failed",
      http: pay.status,
      error: pay.body?.error,
    }),
  );
  process.exit(1);
}

const payment = pay.body;
if (payment.order_id !== orderId) {
  console.log(
    JSON.stringify({
      ok: false,
      reason: "payment_order_mismatch",
      expected: orderId,
      actual: payment.order_id,
    }),
  );
  process.exit(1);
}
if (!(payment.status === "captured" || payment.captured === true)) {
  console.log(
    JSON.stringify({
      ok: false,
      reason: "payment_not_captured",
      status: payment.status,
      captured: payment.captured,
    }),
  );
  process.exit(1);
}
if (expectedMinor > 0 && payment.amount !== expectedMinor) {
  console.log(
    JSON.stringify({
      ok: false,
      reason: "amount_mismatch",
      expectedMinor,
      actual: payment.amount,
    }),
  );
  process.exit(1);
}
if ((payment.currency ?? "INR").toUpperCase() !== (billing?.charge_currency ?? "INR").toUpperCase()) {
  console.log(JSON.stringify({ ok: false, reason: "currency_mismatch", currency: payment.currency }));
  process.exit(1);
}

if (sub.status === "active") {
  console.log(JSON.stringify({ ok: true, idempotent: true, sub_status: sub.status, payId }));
  process.exit(0);
}

const { data: confirm, error: confirmErr } = await sb.rpc("confirm_razorpay_subscription_for_user", {
  p_user_id: sub.user_id,
  p_subscription_id: subscriptionId,
  p_provider_payment_id: payId,
  p_provider_subscription_id: orderId,
});

const { data: after } = await sb
  .from("user_subscriptions")
  .select("status, plan_tier")
  .eq("id", subscriptionId)
  .single();

console.log(
  JSON.stringify({
    ok: !confirmErr && confirm?.success === true,
    payId,
    razorpay: {
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
    },
    confirm,
    confirmErr: confirmErr?.message ?? null,
    subAfter: after,
  }),
);