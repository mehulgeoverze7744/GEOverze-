import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { quoteGvrzeCoupon } from "./couponService.server.ts";

const QuoteSchema = z.object({
  code: z.string().min(1).max(64),
  checkout_type: z.enum(["gstore", "membership"]),
  amount_minor: z.number().int().min(0).max(100_000_000),
  access_token: z.string().min(10).optional(),
});

export type QuoteGvrzeCouponResult =
  | {
      valid: true;
      code: string;
      username: string;
      percent: number;
      discount_minor: number;
      amount_minor: number;
      payable_minor: number;
      message: string;
    }
  | { valid: false; error: string };

async function resolveRedeemerId(accessToken: string | undefined): Promise<string | null> {
  if (!accessToken) return null;
  const url = process.env["VITE_SUPABASE_URL"];
  const anonKey = process.env["VITE_SUPABASE_ANON_KEY"];
  if (!url || !anonKey) return null;
  const client = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { data } = await client.auth.getUser(accessToken);
  return data.user?.id ?? null;
}

export const quoteGvrzeCouponFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => QuoteSchema.parse(raw))
  .handler(async ({ data }): Promise<QuoteGvrzeCouponResult> => {
    const redeemerUserId = await resolveRedeemerId(data.access_token);
    const quoted = await quoteGvrzeCoupon({
      code: data.code,
      checkoutType: data.checkout_type,
      amountMinor: data.amount_minor,
      redeemerUserId,
    });
    if ("error" in quoted) {
      return { valid: false, error: quoted.error };
    }
    return {
      valid: true,
      code: quoted.code,
      username: quoted.username,
      percent: quoted.percent,
      discount_minor: quoted.discountMinor,
      amount_minor: quoted.amountMinor,
      payable_minor: quoted.payableMinor,
      message: quoted.message,
    };
  });
