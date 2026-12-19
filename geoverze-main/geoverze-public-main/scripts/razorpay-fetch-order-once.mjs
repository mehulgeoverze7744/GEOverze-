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
    /* no local env */
  }
  return "";
}

const key = env("RAZORPAY_KEY_ID") || env("VITE_RAZORPAY_KEY_ID");
const secret = env("RAZORPAY_KEY_SECRET");
if (!key || !secret) {
  console.log(JSON.stringify({ ok: false, reason: "missing_credentials" }));
  process.exit(0);
}

const auth = Buffer.from(`${key}:${secret}`).toString("base64");
const orderId = process.argv[2] ?? "order_UDpzaN46j0RxWZ";

const orderRes = await fetch(`https://api.razorpay.com/v1/orders/${orderId}`, {
  headers: { Authorization: `Basic ${auth}` },
});
const orderBody = await orderRes.json();
const payRes = await fetch(`https://api.razorpay.com/v1/orders/${orderId}/payments`, {
  headers: { Authorization: `Basic ${auth}` },
});
const payBody = await payRes.json();

console.log(
  JSON.stringify({
    ok: orderRes.ok,
    keyPrefix: key.slice(0, 12),
    secretLen: secret.length,
    live: key.startsWith("rzp_live"),
    orderHttp: orderRes.status,
    orderError: orderBody.error,
    order: {
      status: orderBody.status,
      amount: orderBody.amount,
      currency: orderBody.currency,
    },
    paymentsHttp: payRes.status,
    paymentsError: payBody.error,
    payments: (payBody.items ?? []).map((p) => ({
      id: p.id,
      status: p.status,
      captured: p.captured,
      amount: p.amount,
      currency: p.currency,
    })),
  }),
);