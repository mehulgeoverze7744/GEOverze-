/**
 * Shared admin authorization predicates.
 *
 * Privileged access requires a verified Supabase Auth identity. Role comes from
 * public.user_roles via is_admin(). GSTORE_ADMIN_EMAILS remains a backward-
 * compatible extra allowlist and never grants access to unverified emails.
 */

export type AdminIdentity = {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
};

export type AdminAccessOk = {
  ok: true;
  userId: string;
  email: string;
};

export type AdminAccessDenied = {
  ok: false;
  status: 401 | 403;
  message: string;
};

export type AdminAccessResult = AdminAccessOk | AdminAccessDenied;

export function normalizeAdminEmail(email: string | null | undefined): string {
  return email?.trim().toLowerCase() ?? "";
}

export function parseAdminEmailAllowlist(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((entry) => normalizeAdminEmail(entry))
    .filter(Boolean);
}

export function isAllowlistedAdminEmail(
  email: string | null | undefined,
  allowlist: readonly string[],
): boolean {
  const normalized = normalizeAdminEmail(email);
  return normalized.length > 0 && allowlist.includes(normalized);
}

export function isVerifiedEmailIdentity(user: AdminIdentity | null | undefined): boolean {
  if (!user?.id) return false;
  const email = normalizeAdminEmail(user.email);
  if (!email || !email.includes("@")) return false;
  return Boolean(user.email_confirmed_at);
}

export function resolveAdminAccess(opts: {
  user: AdminIdentity | null | undefined;
  hasAdminRole: boolean;
  allowlist?: readonly string[];
}): AdminAccessResult {
  if (!opts.user?.id) {
    return { ok: false, status: 401, message: "Not authenticated." };
  }
  if (!isVerifiedEmailIdentity(opts.user)) {
    return { ok: false, status: 403, message: "Verified email identity required." };
  }
  const email = normalizeAdminEmail(opts.user.email);
  const allowlist = opts.allowlist ?? [];
  if (opts.hasAdminRole || isAllowlistedAdminEmail(email, allowlist)) {
    return { ok: true, userId: opts.user.id, email };
  }
  return { ok: false, status: 403, message: "Admin access required." };
}
