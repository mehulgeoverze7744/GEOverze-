import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isPrivilegedRole } from "@/lib/supabase/client";
import { signOut } from "@/lib/supabase/auth-sync";
import { selectRole, useAuthStore } from "@/stores/authStore";

import { oauthErrorFromLocation, resolveAdminCallbackView } from "@/features/auth/adminOAuth";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [{ title: "Signing in — GVRZE Admin" }],
  }),
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const role = useAuthStore(selectRole);
  const roleChecked = useAuthStore((s) => s.roleChecked);
  const [urlError, setUrlError] = useState<string | null>(null);

  const view = resolveAdminCallbackView({
    status,
    roleChecked,
    privileged: isPrivilegedRole(role),
    urlError,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    setUrlError(oauthErrorFromLocation(window.location.href));
  }, []);

  useEffect(() => {
    if (view === "signed-in") {
      void navigate({ to: "/" });
    }
    if (view === "signed-out") {
      void navigate({ to: "/login" });
    }
  }, [navigate, view]);

  if (view === "error") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-4">
        <div className="max-w-sm space-y-4 text-center">
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertDescription>{urlError}</AlertDescription>
          </Alert>
          <Button asChild>
            <Link to="/login">Back to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (view === "access-denied") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-4">
        <div className="max-w-sm space-y-4 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <ShieldAlert className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">Access denied</h1>
          <p className="text-sm text-muted-foreground">
            Google sign-in succeeded, but this account is not an authorized GVRZE administrator.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              void signOut().then(() => navigate({ to: "/login" }));
            }}
          >
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <p className="text-sm text-muted-foreground">Completing Google sign-in…</p>
    </div>
  );
}
