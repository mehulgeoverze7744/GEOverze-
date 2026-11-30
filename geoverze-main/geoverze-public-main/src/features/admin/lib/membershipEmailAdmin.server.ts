import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { retryMembershipEmailById } from "@/lib/notifications/membershipEmails.server";

function anonClient(accessToken: string) {
  const url = process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"] ?? "";
  const anonKey = process.env["VITE_SUPABASE_ANON_KEY"] ?? "";
  if (!url || !anonKey) throw new Error("Supabase is not configured.");
  return createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

const RetrySchema = z.object({
  access_token: z.string().min(10),
  notice_id: z.string().uuid(),
});

export const retryMembershipEmailFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => RetrySchema.parse(raw))
  .handler(async ({ data }): Promise<{ ok: boolean; result: string }> => {
    const sb = anonClient(data.access_token);
    const { data: isAdmin, error } = await sb.rpc("is_admin");
    if (error) throw new Error(error.message);
    if (!isAdmin) throw new Error("Admin role required.");
    const result = await retryMembershipEmailById(data.notice_id);
    return { ok: result === "retried" || result === "sent", result };
  });
