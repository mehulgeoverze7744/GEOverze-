/**
 * List/delete Razorpay customer card tokens for the signed-in user.
 * Razorpay helpers are imported only inside handlers so this file is safe
 * for createServerFn client imports. Never returns PAN/CVV.
 */

import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  GSTORE_SAVED_PAYMENT_CAPABILITIES,
  maskGstoreCardLast4,
  parseGstoreCardNetwork,
  type GstoreSavedCard,
} from "./gstoreSavedPayment";

const TokenSchema = z.object({
  access_token: z.string().min(10),
});

const DeleteSchema = z.object({
  access_token: z.string().min(10),
  customerId: z.string().min(3),
  tokenId: z.string().min(3),
});

export type GstoreSavedPaymentListResult = {
  methods: GstoreSavedCard[];
  canAddWithoutCharge: false;
  limitation: string;
  providerConfigured: boolean;
  error: string | null;
};

type RazorpayCustomerList = {
  items?: Array<{ id?: string }>;
};

type RazorpayTokenList = {
  items?: Array<{
    id?: string;
    card?: { last4?: string; network?: string } | null;
  }>;
};

async function userFromAccessToken(accessToken: string): Promise<{ id: string; email: string }> {
  const url = process.env["VITE_SUPABASE_URL"];
  const anonKey = process.env["VITE_SUPABASE_ANON_KEY"];
  if (!url || !anonKey) throw new Error("Supabase not configured.");
  const sb = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { data, error } = await sb.auth.getUser(accessToken);
  if (error || !data.user?.id) throw new Error("Sign in to manage payment methods.");
  const email = (data.user.email ?? "").trim();
  if (!email) throw new Error("Your account has no email, so saved cards cannot be loaded.");
  return { id: data.user.id, email };
}

async function razorpayFetch<T>(method: "GET" | "DELETE", path: string): Promise<T> {
  const { getRazorpayKeyId, getRazorpayKeySecret } = await import("@/lib/payments/razorpayServer");
  const keyId = getRazorpayKeyId();
  const secret = getRazorpayKeySecret();
  const auth = Buffer.from(`${keyId}:${secret}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Razorpay ${method} ${path} failed (${res.status}): ${body.slice(0, 180)}`);
  }
  if (res.status === 204) return {} as T;
  const text = await res.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

async function listTokensForEmail(email: string): Promise<GstoreSavedCard[]> {
  const customers = await razorpayFetch<RazorpayCustomerList>(
    "GET",
    `/customers?email=${encodeURIComponent(email)}&count=1`,
  );
  const customerId = customers.items?.[0]?.id;
  if (!customerId) return [];

  const tokens = await razorpayFetch<RazorpayTokenList>("GET", `/customers/${customerId}/tokens`);
  const methods: GstoreSavedCard[] = [];
  for (const item of tokens.items ?? []) {
    const last4 = maskGstoreCardLast4(item.card?.last4 ?? "").replace(/^\*+/, "");
    if (!item.id || last4.length !== 4) continue;
    methods.push({
      tokenId: item.id,
      customerId,
      last4,
      network: parseGstoreCardNetwork(item.card?.network),
      isDefault: false,
    });
  }
  return methods;
}

export const listGstoreSavedCardsFn = createServerFn({ method: "GET" })
  .validator((raw: unknown) => TokenSchema.parse(raw))
  .handler(async ({ data }): Promise<GstoreSavedPaymentListResult> => {
    const user = await userFromAccessToken(data.access_token);
    const { isRazorpayServerConfigured } = await import("@/lib/payments/razorpayServer");
    const base: GstoreSavedPaymentListResult = {
      methods: [],
      canAddWithoutCharge: false,
      limitation: GSTORE_SAVED_PAYMENT_CAPABILITIES.addLimitation,
      providerConfigured: isRazorpayServerConfigured(),
      error: null,
    };
    if (!base.providerConfigured) return base;
    try {
      const methods = await listTokensForEmail(user.email);
      if (methods.length === 1) methods[0]!.isDefault = true;
      return { ...base, methods };
    } catch (error) {
      return {
        ...base,
        error: error instanceof Error ? error.message : "Could not load saved cards.",
      };
    }
  });

export const deleteGstoreSavedCardFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => DeleteSchema.parse(raw))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const user = await userFromAccessToken(data.access_token);
    const { isRazorpayServerConfigured } = await import("@/lib/payments/razorpayServer");
    if (!isRazorpayServerConfigured()) {
      throw new Error("Razorpay is not configured.");
    }
    const methods = await listTokensForEmail(user.email);
    const owned = methods.find(
      (card) => card.tokenId === data.tokenId && card.customerId === data.customerId,
    );
    if (!owned) throw new Error("That saved card was not found on your account.");
    await razorpayFetch("DELETE", `/customers/${data.customerId}/tokens/${data.tokenId}`);
    return { ok: true };
  });
