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

const secret = env("RAZORPAY_KEY_SECRET");
const key = env("RAZORPAY_KEY_ID") || env("VITE_RAZORPAY_KEY_ID");
console.log(
  JSON.stringify({
    keyPrefix: key.slice(0, 12),
    secretLen: secret.length,
    secretLooksLikeKeyId: /^rzp_(test|live)_/.test(secret),
    frontendKeyPrefix: (env("VITE_RAZORPAY_KEY_ID") || "").slice(0, 12),
    keysMatch: !env("VITE_RAZORPAY_KEY_ID") || env("VITE_RAZORPAY_KEY_ID") === key,
  }),
);