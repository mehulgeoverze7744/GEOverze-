import type { SignInWithOAuthCredentials } from "@supabase/supabase-js";

export const ADMIN_LOGIN_PATH = "/login";
export const ADMIN_OAUTH_CALLBACK_PATH = "/auth/callback";

export function adminGoogleOAuthRedirectTo(origin: string): string {
  return `${origin.replace(/\/$/, "")}${ADMIN_OAUTH_CALLBACK_PATH}`;
}

export function adminGoogleOAuthStart(origin: string): SignInWithOAuthCredentials {
  return {
    provider: "google",
    options: {
      redirectTo: adminGoogleOAuthRedirectTo(origin),
      skipBrowserRedirect: false,
      queryParams: { prompt: "select_account" },
    },
  };
}

export type AdminLoginView = "checking" | "form" | "access-denied" | "signed-in";
export type AdminCallbackView = "error" | "checking" | "access-denied" | "signed-in" | "signed-out";

export function resolveAdminLoginView(opts: {
  signedIn: boolean;
  roleChecked: boolean;
  privileged: boolean;
}): AdminLoginView {
  if (opts.signedIn && !opts.roleChecked) return "checking";
  if (opts.signedIn && opts.privileged) return "signed-in";
  if (opts.signedIn && opts.roleChecked && !opts.privileged) return "access-denied";
  return "form";
}

export function resolveAdminCallbackView(opts: {
  status: "unknown" | "signed-out" | "signed-in";
  roleChecked: boolean;
  privileged: boolean;
  urlError: string | null;
}): AdminCallbackView {
  if (opts.urlError) return "error";
  if (opts.status === "unknown" || (opts.status === "signed-in" && !opts.roleChecked)) {
    return "checking";
  }
  if (opts.status === "signed-in" && opts.privileged) return "signed-in";
  if (opts.status === "signed-in" && opts.roleChecked && !opts.privileged) return "access-denied";
  return "signed-out";
}

export function oauthErrorFromLocation(href: string): string | null {
  try {
    const url = new URL(href);
    const hash = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : url.hash);
    const raw =
      url.searchParams.get("error_description") ||
      url.searchParams.get("error") ||
      hash.get("error_description") ||
      hash.get("error");
    const value = raw?.trim() ?? "";
    return value.length > 0 ? value : null;
  } catch {
    return null;
  }
}
