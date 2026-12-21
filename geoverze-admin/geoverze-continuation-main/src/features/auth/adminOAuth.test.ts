import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  ADMIN_OAUTH_CALLBACK_PATH,
  adminGoogleOAuthRedirectTo,
  adminGoogleOAuthStart,
  oauthErrorFromLocation,
  resolveAdminCallbackView,
  resolveAdminLoginView,
} from "./adminOAuth";

describe("adminGoogleOAuthStart", () => {
  it("starts Google OAuth against the admin callback, never a password grant", () => {
    const start = adminGoogleOAuthStart("https://admin.gvrze.com");
    expect(start.provider).toBe("google");
    expect(start.options?.redirectTo).toBe("https://admin.gvrze.com/auth/callback");
    expect(start.options?.skipBrowserRedirect).toBe(false);
    expect(start.options?.queryParams).toEqual({ prompt: "select_account" });
  });

  it("strips a trailing slash from the origin", () => {
    expect(adminGoogleOAuthRedirectTo("https://admin.gvrze.com/")).toBe(
      `https://admin.gvrze.com${ADMIN_OAUTH_CALLBACK_PATH}`,
    );
  });
});

describe("resolveAdminLoginView", () => {
  it("redirects privileged sessions to the dashboard", () => {
    expect(
      resolveAdminLoginView({ signedIn: true, roleChecked: true, privileged: true }),
    ).toBe("signed-in");
  });

  it("denies unauthorized Google sessions instead of opening the dashboard", () => {
    expect(
      resolveAdminLoginView({ signedIn: true, roleChecked: true, privileged: false }),
    ).toBe("access-denied");
  });

  it("shows Google sign-in for signed-out visitors", () => {
    expect(
      resolveAdminLoginView({ signedIn: false, roleChecked: true, privileged: false }),
    ).toBe("form");
  });
});

describe("resolveAdminCallbackView", () => {
  it("waits while the OAuth session is still restoring", () => {
    expect(
      resolveAdminCallbackView({
        status: "unknown",
        roleChecked: false,
        privileged: false,
        urlError: null,
      }),
    ).toBe("checking");
  });

  it("does not send unauthorized Google users to the dashboard", () => {
    expect(
      resolveAdminCallbackView({
        status: "signed-in",
        roleChecked: true,
        privileged: false,
        urlError: null,
      }),
    ).toBe("access-denied");
  });
});

describe("oauthErrorFromLocation", () => {
  it("reads provider errors from the callback query", () => {
    expect(
      oauthErrorFromLocation("https://admin.gvrze.com/auth/callback?error_description=access_denied"),
    ).toBe("access_denied");
  });

  it("returns null when the callback succeeded", () => {
    expect(oauthErrorFromLocation("https://admin.gvrze.com/auth/callback?code=abc")).toBe(null);
  });
});

describe("LoginPage source", () => {
  const loginSource = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "LoginPage.tsx"),
    "utf8",
  );

  it("does not render password or email/password login", () => {
    expect(loginSource).not.toMatch(/signInWithPassword/);
    expect(loginSource).not.toMatch(/type=["']password["']/);
    expect(loginSource).not.toMatch(/type=["']email["']/);
    expect(loginSource).not.toMatch(/Forgot password/i);
    expect(loginSource).not.toMatch(/forgot-password/);
    expect(loginSource).not.toMatch(/Password \(optional\)/);
    expect(loginSource).not.toMatch(/Email address/);
  });

  it("wires Continue with Google to signInWithOAuth", () => {
    expect(loginSource).toMatch(/signInWithOAuth/);
    expect(loginSource).toMatch(/adminGoogleOAuthStart/);
    expect(loginSource).toMatch(/Continue with Google/);
  });
});
