import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";

import { mapAuthError, oauthCallbackUrl, rememberAuthRedirect } from "@/features/auth/lib/oauth";
import { gstoreAccountView } from "@/features/store/lib/gstoreAccountView";
import {
  gstoreProfileChanges,
  gstoreProfileFormIsValid,
  normalizeGstoreProfileForm,
  phoneFromAuthUser,
  validateGstoreProfileForm,
  type GstoreProfileErrors,
  type GstoreProfileValues,
} from "@/features/store/lib/gstoreProfileForm";
import { bumpProfileEpoch, sessionIdentityFromProfile } from "@/features/profile/lib/profileIdentity";
import { refreshCurrentProfile } from "@/lib/supabase/auth-sync";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";
import { useProfileStore } from "@/stores/profileStore";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import { StorefrontNav } from "../storefront/StorefrontNav";

const EMPTY: GstoreProfileValues = { name: "", phone: "", email: "" };

type FieldKey = keyof GstoreProfileValues;

/**
 * Gstore My Profile. Name is public.profiles.display_name, email is the
 * shared Supabase auth email, phone is optional auth user metadata.
 */
export function GstoreMyProfileScreen() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const view = gstoreAccountView(status);
  const ownerId = useProfileStore((s) => s.ownerId);
  const profileStatus = useProfileStore((s) => s.status);
  const profileLoaded = useProfileStore((s) => s.loaded);
  const updateProfile = useProfileStore((s) => s.update);

  const [values, setValues] = useState<GstoreProfileValues>(EMPTY);
  const [original, setOriginal] = useState<GstoreProfileValues>(EMPTY);
  const [editing, setEditing] = useState<Record<FieldKey, boolean>>({
    name: false,
    phone: false,
    email: false,
  });
  const [errors, setErrors] = useState<GstoreProfileErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formNote, setFormNote] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const hydrateToken = useRef(0);
  const hydratedFor = useRef<string | null>(null);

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
    if (hydratedFor.current === user.id) return;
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
      setEditing({ name: false, phone: false, email: false });
      if (!sessionUser || error) {
        if (!next.name && !next.email) {
          setFormError("Could not load your profile.");
        }
      } else if (owned && cache.status === "error") {
        setFormError(cache.loadError ?? "Could not load your profile.");
      }
      setHydrating(false);
    })();
  }, [view, user, ownerId, profileStatus, profileLoaded]);

  const update = (key: FieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError(null);
    if (formNote) setFormNote(null);
  };

  const onEdit = (key: FieldKey) => {
    setEditing((prev) => ({ ...prev, [key]: true }));
    if (formNote) setFormNote(null);
    window.requestAnimationFrame(() => {
      document.getElementById(`gstore-profile-${key}`)?.focus();
    });
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saveLock.current || saving || hydrating || !user) return;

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
      return;
    }

    saveLock.current = true;
    setSaving(true);
    setErrors({});
    setFormError(null);
    setFormNote(null);

    const notes: string[] = [];
    try {
      if (changes.name !== undefined) {
        const previousCache = useProfileStore.getState();
        const previousSession = useAuthStore.getState().user;
        bumpProfileEpoch();
        updateProfile({ displayName: changes.name });
        if (previousSession && previousSession.id === user.id) {
          setSession(
            sessionIdentityFromProfile(
              { id: user.id, email: previousSession.email },
              {
                displayName: changes.name,
                username: previousCache.username,
                country: previousCache.country,
                avatarId: previousCache.avatarId,
                avatarUrl: previousCache.avatarUrl,
              },
            ),
          );
        }

        const { error } = await supabase
          .from("profiles")
          .update({ display_name: changes.name })
          .eq("id", user.id);

        if (error) {
          bumpProfileEpoch();
          updateProfile({
            displayName: previousCache.displayName,
            username: previousCache.username,
            bio: previousCache.bio,
            country: previousCache.country,
            joinedAt: previousCache.joinedAt,
            avatarId: previousCache.avatarId,
            avatarUrl: previousCache.avatarUrl,
            ownerId: previousCache.ownerId,
            loaded: previousCache.loaded,
            status: previousCache.status,
            loadError: previousCache.loadError,
          });
          if (previousSession) setSession(previousSession);
          throw new Error("Could not save your name. Nothing was changed.");
        }

        await supabase.auth.updateUser({ data: { display_name: changes.name } });
        notes.push("Name updated.");
      }

      if (changes.phone !== undefined) {
        const { error } = await supabase.auth.updateUser({ data: { phone: changes.phone } });
        if (error) throw new Error(mapAuthError(error.message, error.code));
        notes.push(changes.phone ? "Phone updated." : "Phone number removed.");
      }

      if (changes.email) {
        rememberAuthRedirect("/gstore/account/profile");
        const { data, error } = await supabase.auth.updateUser(
          { email: changes.email },
          { emailRedirectTo: oauthCallbackUrl() },
        );
        if (error) throw new Error(mapAuthError(error.message, error.code));
        const confirmed =
          (data.user?.email ?? "").toLowerCase() === changes.email.toLowerCase();
        if (confirmed) {
          const current = useAuthStore.getState().user;
          if (current && current.id === user.id) {
            setSession({ ...current, email: data.user?.email ?? changes.email });
          }
          notes.push("Email updated.");
        } else {
          notes.push(
            "Check your inbox to confirm the new email. Your current email stays active until then.",
          );
        }
      }

      bumpProfileEpoch();
      refreshCurrentProfile();
      const { data: latest } = await supabase.auth.getUser();
      const latestUser = latest.user && latest.user.id === user.id ? latest.user : null;
      const saved = normalizeGstoreProfileForm({
        name: changes.name ?? values.name,
        phone: latestUser ? phoneFromAuthUser(latestUser) : (changes.phone ?? values.phone),
        email: latestUser?.email ?? useAuthStore.getState().user?.email ?? original.email,
      });
      setOriginal(saved);
      setValues(saved);
      setEditing({ name: false, phone: false, email: false });
      setFormNote(notes.join(" "));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save your profile. Please try again.");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const loadingShell = view === "loading" || view === "guest" || (view === "account" && hydrating);

  return (
    <div id="gvrze-storefront" className="gvrze-gstore-account">
      <StorefrontNav variant="solid" chrome="account" />
      <main className="gstore-account-main" aria-busy={loadingShell} aria-live="polite">
        {loadingShell ? null : (
          <form className="gstore-profile-form" onSubmit={(event) => void onSubmit(event)} noValidate>
            <h1 className="gstore-account-title">My Profile</h1>

            {formError ? (
              <p className="gstore-account-banner" role="alert">
                {formError}
              </p>
            ) : null}
            {formNote ? <p className="gstore-account-note">{formNote}</p> : null}

            <ProfileField
              id="name"
              label="Name"
              value={values.name}
              editing={editing.name}
              error={errors.name}
              autoComplete="name"
              onEdit={() => onEdit("name")}
              onChange={(value) => update("name", value)}
            />
            <ProfileField
              id="phone"
              label="Phone"
              value={values.phone}
              editing={editing.phone}
              error={errors.phone}
              autoComplete="tel"
              inputMode="tel"
              onEdit={() => onEdit("phone")}
              onChange={(value) => update("phone", value)}
            />
            <ProfileField
              id="email"
              label="Email"
              value={values.email}
              editing={editing.email}
              error={errors.email}
              autoComplete="email"
              inputMode="email"
              onEdit={() => onEdit("email")}
              onChange={(value) => update("email", value)}
            />

            <button type="submit" className="gstore-account-submit" disabled={saving}>
              {saving ? "SAVING" : "SUBMIT"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

function ProfileField({
  id,
  label,
  value,
  editing,
  error,
  autoComplete,
  inputMode,
  onEdit,
  onChange,
}: {
  id: FieldKey;
  label: string;
  value: string;
  editing: boolean;
  error?: string;
  autoComplete: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  onEdit: () => void;
  onChange: (value: string) => void;
}) {
  const inputId = `gstore-profile-${id}`;
  const errorId = `${inputId}-error`;
  return (
    <div className="gstore-profile-field">
      <div className="gstore-profile-field-head">
        <label className="gstore-account-label" htmlFor={inputId}>
          {label}
        </label>
        <button type="button" className="gstore-profile-edit" onClick={onEdit} aria-label={`Edit ${label}`}>
          Edit
        </button>
      </div>
      <input
        id={inputId}
        className="gstore-account-input gstore-profile-input"
        name={id}
        type={id === "email" ? "email" : "text"}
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
