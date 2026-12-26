/** Detect how a Gstore user should reauthenticate before saving profile changes. */

export type GstoreReauthKind = "password" | "google";

export function gstoreProfileReauthKind(user: {
  identities?: Array<{ provider?: string | null } | null> | null;
  app_metadata?: { provider?: string | null; providers?: string[] | null } | null;
} | null | undefined): GstoreReauthKind {
  const identities = user?.identities ?? [];
  const identityProviders = identities
    .map((row) => (row?.provider ?? "").trim().toLowerCase())
    .filter(Boolean);
  const metaProviders = [
    user?.app_metadata?.provider,
    ...(user?.app_metadata?.providers ?? []),
  ]
    .map((value) => (value ?? "").trim().toLowerCase())
    .filter(Boolean);
  const providers = new Set([...identityProviders, ...metaProviders]);

  const hasPassword = providers.has("email") || providers.has("password");
  const hasGoogle = providers.has("google");
  if (hasPassword) return "password";
  if (hasGoogle) return "google";
  return "password";
}

export const GSTORE_PROFILE_PENDING_KEY = "gstore.profile.pending";

export type GstorePendingProfileSave = {
  name: string;
  phone: string;
  email: string;
};

export function storePendingGstoreProfile(values: GstorePendingProfileSave): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(GSTORE_PROFILE_PENDING_KEY, JSON.stringify(values));
}

export function consumePendingGstoreProfile(): GstorePendingProfileSave | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(GSTORE_PROFILE_PENDING_KEY);
  window.sessionStorage.removeItem(GSTORE_PROFILE_PENDING_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GstorePendingProfileSave>;
    if (typeof parsed.name !== "string" || typeof parsed.email !== "string") return null;
    return {
      name: parsed.name,
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      email: parsed.email,
    };
  } catch {
    return null;
  }
}