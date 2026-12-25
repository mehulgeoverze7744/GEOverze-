import { Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";

import {
  isGoogleSignInInFlight,
  startGoogleIdentitySignIn,
} from "@/features/auth/lib/googleGis";
import {
  gstoreAccountFormIsValid,
  normalizeGstoreAccountForm,
  validateGstoreAccountForm,
  type GstoreAccountFormErrors,
  type GstoreAccountFormValues,
} from "@/features/store/lib/gstoreAccountForm";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import { StorefrontNav } from "../storefront/StorefrontNav";

const EMPTY: GstoreAccountFormValues = { name: "", email: "", phone: "" };

const GoogleMark = (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.94 1 10.93 1 12s.43 3.06 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

/**
 * Gstore guest account page. Collects name, email and optional phone.
 * Google uses the existing GIS flow. Email signup still requires the
 * existing password-based account form.
 */
export function GstoreAccountScreen() {
  const navigate = useNavigate();
  const [values, setValues] = useState<GstoreAccountFormValues>(EMPTY);
  const [errors, setErrors] = useState<GstoreAccountFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitNote, setSubmitNote] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const submitLock = useRef(false);
  const googleLock = useRef(false);

  const update = (key: keyof GstoreAccountFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError(null);
    if (submitNote) setSubmitNote(null);
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (submitLock.current || submitting || googlePending) return;

    const nextErrors = validateGstoreAccountForm(values);
    if (!gstoreAccountFormIsValid(nextErrors)) {
      setErrors(nextErrors);
      setFormError(null);
      setSubmitNote(null);
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setErrors({});
    setFormError(null);

    const normalized = normalizeGstoreAccountForm(values);
    setValues(normalized);

    try {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          "gvrze.gstore.accountDraft",
          JSON.stringify(normalized),
        );
      }
      setSubmitNote(
        "Email account creation currently uses the existing password sign-up. Continue with Google, or finish creating your account on the existing sign-up page.",
      );
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not continue. Please try again.",
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const onGoogleClick = async () => {
    if (googleLock.current || googlePending || submitting || isGoogleSignInInFlight()) return;
    googleLock.current = true;
    setGooglePending(true);
    setFormError(null);
    try {
      await startGoogleIdentitySignIn("/gstore/account");
      await navigate({ to: "/gstore/account", replace: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Google sign-in failed. Please try again.";
      if (message !== "GOOGLE_SIGNIN_IN_FLIGHT") {
        setFormError(message);
      }
      googleLock.current = false;
      setGooglePending(false);
    }
  };

  return (
    <div id="gvrze-storefront" className="gvrze-gstore-account">
      <StorefrontNav variant="solid" chrome="account" />
      <main className="gstore-account-main">
        <form className="gstore-account-form" onSubmit={onSubmit} noValidate>
          <h1 className="gstore-account-title">Create an account</h1>

          {formError ? (
            <p className="gstore-account-banner" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="gstore-account-field">
            <label className="gstore-account-label" htmlFor="gstore-account-name">
              Name*
            </label>
            <input
              id="gstore-account-name"
              className="gstore-account-input"
              name="name"
              autoComplete="name"
              placeholder="Sarvadnya Mistry"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "gstore-account-name-error" : undefined}
              required
            />
            {errors.name ? (
              <p id="gstore-account-name-error" className="gstore-account-error">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="gstore-account-field">
            <label className="gstore-account-label" htmlFor="gstore-account-email">
              Email*
            </label>
            <input
              id="gstore-account-email"
              className="gstore-account-input"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="sarvadnyamistry@gmail.com"
              value={values.email}
              onChange={(event) => update("email", event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "gstore-account-email-error" : undefined}
              required
            />
            {errors.email ? (
              <p id="gstore-account-email-error" className="gstore-account-error">
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className="gstore-account-field">
            <label className="gstore-account-label" htmlFor="gstore-account-phone">
              Phone
            </label>
            <input
              id="gstore-account-phone"
              className="gstore-account-input"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 9167515486"
              value={values.phone}
              onChange={(event) => update("phone", event.target.value)}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? "gstore-account-phone-error" : undefined}
            />
            {errors.phone ? (
              <p id="gstore-account-phone-error" className="gstore-account-error">
                {errors.phone}
              </p>
            ) : null}
          </div>

          <p className="gstore-account-login">
            Already have an account?{" "}
            <Link to="/auth/login" search={{ redirect: "/gstore/account" }}>
              Login
            </Link>
          </p>

          <div className="gstore-account-or" aria-hidden="true">
            <span />
            OR
            <span />
          </div>

          <button
            type="button"
            className="gstore-account-google"
            onClick={() => void onGoogleClick()}
            disabled={googlePending || submitting}
          >
            {GoogleMark}
            <span>{googlePending ? "Completing Google sign-in…" : "Sign In with Google"}</span>
          </button>

          <button
            type="submit"
            className="gstore-account-submit"
            disabled={submitting || googlePending}
          >
            {submitting ? "SUBMITTING" : "SUBMIT"}
          </button>

          {submitNote ? (
            <p className="gstore-account-note" role="status">
              {submitNote}{" "}
              <Link to="/auth/signup">Open existing sign-up</Link>
            </p>
          ) : null}
        </form>
      </main>
    </div>
  );
}
