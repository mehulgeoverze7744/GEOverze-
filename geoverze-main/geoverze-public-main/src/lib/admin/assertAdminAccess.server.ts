import { createClient, type User } from "@supabase/supabase-js";

import {
  parseAdminEmailAllowlist,
  resolveAdminAccess,
  type AdminIdentity,
} from "./assertAdminAccess";

function identityFromUser(user: User): AdminIdentity {
  return {
    id: user.id,
    email: user.email,
    email_confirmed_at: user.email_confirmed_at,
  };
}

export function getGstoreAdminEmailAllowlist(): string[] {
  return parseAdminEmailAllowlist(process.env["GSTORE_ADMIN_EMAILS"]);
}

export async function assertAdminFromAccessToken(
  accessToken: string,
): Promise<{ userId: string; email: string }> {
  const url = process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"] ?? "";
  const anonKey = process.env["VITE_SUPABASE_ANON_KEY"] ?? process.env["SUPABASE_ANON_KEY"] ?? "";
  if (!url || !anonKey) throw new Error("Supabase is not configured.");

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });

  const {
    data: { user },
    error,
  } = await userClient.auth.getUser(accessToken);
  if (error || !user) throw new Error("Not authenticated.");

  const { data: isAdmin, error: adminError } = await userClient.rpc("is_admin");
  const resolved = resolveAdminAccess({
    user: identityFromUser(user),
    hasAdminRole: Boolean(isAdmin) && !adminError,
    allowlist: getGstoreAdminEmailAllowlist(),
  });
  if (!resolved.ok) throw new Error(resolved.message);
  return { userId: resolved.userId, email: resolved.email };
}
