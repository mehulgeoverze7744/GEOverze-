import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { mapAuthError } from "@/features/auth/lib/oauth";
import { isGoogleSignInInFlight, startGoogleIdentitySignIn } from "@/features/auth/lib/googleGis";
import { PhoneCountryInput } from "@/features/store/components/PhoneCountryInput";
import { gstoreAccountView } from "@/features/store/lib/gstoreAccountView";
import {
  gstoreProfileChanges,
  gstoreProfileFormIsValid,
  normalizeGstoreProfileForm,
  phoneFromAuthUser,
  splitGstoreProfilePhone,
  validateGstoreProfileForm,
  type GstoreProfileErrors,
  type GstoreProfileValues,
} from "@/features/store/lib/gstoreProfileForm";
import { persistGstoreProfile } from "@/features/store/lib/gstoreProfilePersist";
import {
  consumePendingGstoreProfile,
  gstoreProfileReauthKind,
  storePendingGstoreProfile,
  type GstoreReauthKind,
} from "@/features/store/lib/gstoreProfileReauth";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";
import { useProfileStore } from "@/stores/profileStore";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import { StorefrontNav } from "../storefront/StorefrontNav";

const EMPTY: GstoreProfileValues = { name: "", phone: "", email: "", phoneIso: "IN", phoneNational: "" };

/**
 * Gstore My Profile. Read-only until Edit Profile. Saving requires
 * password or Google reauthentication. Never stores a password.
 */
export function GstoreMyProfileScreen() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const view = gstoreAccountView(status);
  const ownerId = useProfileStore((s) => s.ownerId);
  const profileStatus = useProfileStore((s) => s.status);
  const profileLoaded = useProfileStore((s) => s.loaded);

  const [values, setValues] = useState<GstoreProfileValues>(EMPTY);
  const [original, setOriginal] = useState<GstoreProfileValues>(EMPTY);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<GstoreProfileErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formNote, setFormNote] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const [reauthKind, setReauthKind] = useState<GstoreReauthKind>("password");
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthError, setReauthError] = useState<string | null>(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const saveLock = useRef(false);
  const hydrateToken = useRef(0);
  const hydratedFor = useRef<string | null>(null);
  const pendingApply = useRef(false);

  useEffect(() => {
    if (view === "guest") {
      void navigate({ to: "/gstore/account", replace: true });
    }
  }, [navigate, view]);

  useEffect(() => {
    if (view !== "account" || !user) {
      hydratedFor.current = null;
      return;
    }
    if (hydratedFor.current === user.id && !pendingApply.current) return;
    const cacheReady = ownerId === user.id && (profileLoaded || profileStatus === "error");
    if (!cacheReady && (profileStatus === "idle" || profileStatus === "loading")) return;

    const token = ++hydrateToken.current;
    hydratedFor.current = user.id;
    setHydrating(true);
    setFormError(null);

    void (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (token !== hydrateToken.current) return;
      const cache = useProfileStore.getState();
      const owned = cache.ownerId === user.id;
      const sessionUser = data.user && data.user.id === user.id ? data.user : null;
      const next: GstoreProfileValues = normalizeGstoreProfileForm({
        name: owned ? (cache.displayName ?? "") : (user.displayName ?? ""),
        phone: phoneFromAuthUser(sessionUser),
        email: sessionUser?.email ?? user.email ?? "",
      });
      setOriginal(next);
      setValues(next);
      setEditing(false);
      if (!sessionUser || error) {
        if (!next.name && !next.email) {
          setFormError("Could not load your profile.");
        }
      } else if (owned && cache.status === "error") {
        setFormError(cache.loadError ?? "Could not load your profile.");
      }

      const pending = consumePendingGstoreProfile();
      if (pending && sessionUser) {
        pendingApply.current = true;
        const pendingValues = normalizeGstoreProfileForm(pending);
        setValues(pendingValues);
        try {
          const result = await persistGstoreProfile({
            userId: user.id,
            original: next,
            values: pendingValues,
          });
          if (token !== hydrateToken.current) return;
          setOriginal(result.saved);
          setValues(result.saved);
          setEditing(false);
          setFormNote(result.notes.join(" "));
          toast.success(result.notes.join(" "));
        } catch (saveError) {
          if (token !== hydrateToken.current) return;
          setEditing(true);
          setFormError(
            saveError instanceof Error ? saveError.message : "Could not save your profile. Please try again.",
          );
        } finally {
          pendingApply.current = false;
        }
      }
      setHydrating(false);
    })();
  }, [view, user, ownerId, profileStatus, profileLoaded]);

  const update = (patch: Partial<GstoreProfileValues>) => {
    setValues((prev) => ({ ...prev, ...patch }));
    setErrors({});
    if (formError) setFormError(null);
    if (formNote) setFormNote(null);
  };

  const closeReauth = () => {
    setReauthOpen(false);
    setReauthPassword("");
    setReauthError(null);
    setReauthBusy(false);
  };

  const applySave = async () => {
    if (!user || saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setFormError(null);
    setFormNote(null);
    try {
      const result = await persistGstoreProfile({
        userId: user.id,
        original,
        values,
      });
      setOriginal(result.saved);
      setValues(result.saved);
      setEditing(false);
      setFormNote(result.notes.join(" "));
      toast.success(result.notes.join(" "));
      closeReauth();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save your profile. Please try again.");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const onPrimaryAction = () => {
    if (saving || hydrating || !user) return;
    if (!editing) {
      setEditing(true);
      setFormNote(null);
      setFormError(null);
      window.requestAnimationFrame(() => {
        document.getElementById("gstore-profile-name")?.focus();
      });
      return;
    }

    const nextErrors = validateGstoreProfileForm(values);
    if (!gstoreProfileFormIsValid(nextErrors)) {
      setErrors(nextErrors);
      setFormError(null);
      setFormNote(null);
      return;
    }

    const changes = gstoreProfileChanges(original, values);
    if (!changes.name && changes.phone === undefined && !changes.email) {
      setErrors({});
      setFormError(null);
      setFormNote("No changes to save.");
      setEditing(false);
      return;
    }

    void (async () => {
      const { data } = await supabase.auth.getUser();
      setReauthKind(gstoreProfileReauthKind(data.user));
      setReauthPassword("");
      setReauthError(null);
      setReauthOpen(true);
    })();
  };

  const onPasswordReauth = async (event: React.FormEvent) => {
    event.preventDefault();
    if (reauthBusy || saving) return;
    const email = original.email.trim();
    if (!email) {
      setReauthError("Your account email is required to confirm this change.");
      return;
    }
    if (!reauthPassword) {
      setReauthError("Enter your password to confirm these changes.");
      return;
    }
    setReauthBusy(true);
    setReauthError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: reauthPassword,
      });
      if (error) {
        setReauthError(mapAuthError(error.message, error.code));
        setReauthBusy(false);
        return;
      }
      setReauthPassword("");
      await applySave();
    } catch (error) {
      setReauthError(error instanceof Error ? error.message : "Could not verify your password.");
    } finally {
      setReauthBusy(false);
    }
  };

  const onGoogleReauth = async () => {
    if (reauthBusy || saving || isGoogleSignInInFlight()) return;
    setReauthBusy(true);
    setReauthError(null);
    storePendingGstoreProfile({
      name: values.name,
      phone: values.phone,
      email: values.email,
    });
    try {
      const result = await startGoogleIdentitySignIn("/gstore/account/profile");
      if (user && result.userId !== user.id) {
        consumePendingGstoreProfile();
        setReauthError("That Google account does not match the signed-in profile.");
        setReauthBusy(false);
        return;
      }
      consumePendingGstoreProfile();
      await applySave();
    } catch (error) {
      consumePendingGstoreProfile();
      const message =
        error instanceof Error ? error.message : "Google confirmation could not be completed.";
      if (message !== "GOOGLE_SIGNIN_IN_FLIGHT") {
        setReauthError(message);
      }
    } finally {
      setReauthBusy(false);
    }
  };

  const onCancelEdit = () => {
    setValues(original);
    setErrors({});
    setEditing(false);
    setFormError(null);
    closeReauth();
  };

  const loadingShell = view === "loading" || view === "guest" || (view === "account" && hydrating);
  const phoneParts = splitGstoreProfilePhone(values.phone);
  const phoneIso = values.phoneIso ?? phoneParts.iso;
  const phoneNational = values.phoneNational ?? phoneParts.national;

  return (
    <div id="gvrze-storefront" className="gvrze-gstore-account">
      <StorefrontNav variant="solid" chrome="account" />
      <main className="gstore-account-main" aria-busy={loadingShell} aria-live="polite">
        {loadingShell ? null : (
          <form
            className="gstore-profile-form"
            onSubmit={(event) => {
              event.preventDefault();
              onPrimaryAction();
            }}
            noValidate
          >
            <h1 className="gstore-account-title">My Profile</h1>

            {formError ? (
              <p className="gstore-account-banner" role="alert">
                {formError}
              </p>
            ) : null}
            {formNote ? <p className="gstore-account-note">{formNote}</p> : null}

            <ProfileTextField
              id="name"
              label="Name"
              value={values.name}
              editing={editing}
              error={errors.name}
              autoComplete="name"
              onChange={(value) => update({ name: value })}
            />

            <div className="gstore-profile-field">
              <label className="gstore-account-label" htmlFor="gstore-profile-phone">
                Phone
              </label>
              <PhoneCountryInput
                id="gstore-profile-phone"
                iso={phoneIso}
                national={phoneNational}
                readOnly={!editing}
                error={errors.phone}
                onIsoChange={(iso) =>
                  update({
                    phoneIso: iso,
                    phoneNational,
                    phone: values.phone,
                  })
                }
                onNationalChange={(national) =>
                  update({
                    phoneIso,
                    phoneNational: national,
                    phone: national,
                  })
                }
              />
            </div>

            <ProfileTextField
              id="email"
              label="Email"
              value={values.email}
              editing={editing}
              error={errors.email}
              autoComplete="email"
              type="email"
              inputMode="email"
              onChange={(value) => update({ email: value })}
            />

            <div className="gstore-profile-actions">
              {editing ? (
                <button type="button" className="gstore-account-ghost" onClick={onCancelEdit} disabled={saving}>
                  Cancel
                </button>
              ) : null}
              <button type="submit" className="gstore-account-submit" disabled={saving}>
                {saving ? "SAVING" : editing ? "SAVE CHANGES" : "EDIT PROFILE"}
              </button>
            </div>
          </form>
        )}
      </main>

      {reauthOpen ? (
        <div className="gstore-reauth-backdrop" role="presentation" onClick={closeReauth}>
          <div
            className="gstore-reauth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gstore-reauth-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="gstore-reauth-title" className="gstore-reauth-title">
              Confirm your identity
            </h2>
            {reauthKind === "google" ? (
              <>
                <p className="gstore-reauth-copy">
                  This account uses Google sign-in. Confirm with Google to save your profile changes.
                </p>
                {reauthError ? (
                  <p className="gstore-account-error" role="alert">
                    {reauthError}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="gstore-account-google"
                  onClick={() => void onGoogleReauth()}
                  disabled={reauthBusy || saving}
                >
                  {reauthBusy ? "Confirming…" : "Continue with Google"}
                </button>
              </>
            ) : (
              <form onSubmit={(event) => void onPasswordReauth(event)}>
                <p className="gstore-reauth-copy">
                  Enter your password to save these profile changes. Your password is verified securely and is never stored.
                </p>
                <label className="gstore-account-label" htmlFor="gstore-reauth-password">
                  Password
                </label>
                <input
                  id="gstore-reauth-password"
                  className="gstore-account-input gstore-profile-input is-editable"
                  type="password"
                  autoComplete="current-password"
                  value={reauthPassword}
                  onChange={(event) => {
                    setReauthPassword(event.target.value);
                    if (reauthError) setReauthError(null);
                  }}
                />
                {reauthError ? (
                  <p className="gstore-account-error" role="alert">
                    {reauthError}
                  </p>
                ) : null}
                <button type="submit" className="gstore-account-submit" disabled={reauthBusy || saving}>
                  {reauthBusy || saving ? "Confirming…" : "Confirm and save"}
                </button>
              </form>
            )}
            <button type="button" className="gstore-account-ghost" onClick={closeReauth} disabled={reauthBusy || saving}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ProfileTextField({
  id,
  label,
  value,
  editing,
  error,
  autoComplete,
  type = "text",
  inputMode,
  onChange,
}: {
  id: "name" | "email";
  label: string;
  value: string;
  editing: boolean;
  error?: string;
  autoComplete: string;
  type?: "text" | "email";
  inputMode?: "email" | "text";
  onChange: (value: string) => void;
}) {
  const inputId = `gstore-profile-${id}`;
  const errorId = `${inputId}-error`;
  return (
    <div className="gstore-profile-field">
      <label className="gstore-account-label" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={`gstore-account-input gstore-profile-input ${editing ? "is-editable" : "is-readonly"}`}
        name={id}
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        readOnly={!editing}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error ? (
        <p id={errorId} className="gstore-account-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}