import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";

import { PageShell } from "@/components/layout/PageShell";
import { Breadcrumb } from "@/components/shared";
import {
  AuthCheckbox,
  AuthDivider,
  AuthField,
  AuthLayout,
  AuthSubmitButton,
  CountrySelect,
  SocialButton,
  ValidationMessage,
} from "@/features/auth/components";
import { PasswordField, PasswordStrengthMeter } from "@/features/auth/components/PasswordField";
import {
  personNameFieldError,
  registrationEmailFieldError,
} from "@/features/auth/lib/registrationFields";
import {
  collectErrors,
  signupSchema,
  type FieldErrors,
  type SignupValues,
} from "@/features/auth/lib/schemas";
import { validateSignupRegistrationFn } from "@/features/auth/lib/signupRegistration.server";
import { oauthCallbackUrl } from "@/features/auth/lib/oauth";
import {
  interpretSignupResult,
  logSignupFailure,
  rememberVerifyEmail,
} from "@/features/auth/lib/signupResult";
import { useMockRequest } from "@/features/auth/lib/useMockRequest";
import { supabase } from "@/lib/supabase/client";

const EMPTY: SignupValues = {
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
  country: "",
  acceptTerms: true,
  acceptPrivacy: true,
  newsletter: false,
};

/** Account creation. On success the journey chains into email verification. */
export function SignupPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState<SignupValues>({
    ...EMPTY,
    acceptTerms: false,
    acceptPrivacy: false,
  });
  const [errors, setErrors] = useState<FieldErrors<SignupValues>>({});
  const { state, error, run, reset } = useMockRequest();

  const update = <K extends keyof SignupValues>(key: K, value: SignupValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (state === "error") reset();
  };

  const onFirstNameChange = (value: string) => {
    update("firstName", value);
    const message = personNameFieldError(value);
    setErrors((prev) => ({ ...prev, firstName: message }));
  };

  const onLastNameChange = (value: string) => {
    update("lastName", value);
    const message = personNameFieldError(value);
    setErrors((prev) => ({ ...prev, lastName: message }));
  };

  const onNameBlur = (key: "firstName" | "lastName") => {
    const trimmed = values[key].trim();
    if (trimmed !== values[key]) update(key, trimmed);
    const message = personNameFieldError(trimmed);
    setErrors((prev) => ({ ...prev, [key]: message }));
  };

  const onEmailBlur = () => {
    const trimmed = values.email.trim();
    if (trimmed !== values.email) update("email", trimmed);
    const message = registrationEmailFieldError(trimmed);
    setErrors((prev) => ({ ...prev, email: message }));
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clientParsed = signupSchema.safeParse(values);
    if (!clientParsed.success) {
      setErrors(collectErrors<SignupValues>(clientParsed.error));
      return;
    }
    const serverValidated = await validateSignupRegistrationFn({ data: values });
    if (!serverValidated.ok) {
      setErrors(serverValidated.errors);
      return;
    }
    const registration = serverValidated.data;
    setErrors({});
    const ok = await run({
      action: async () => {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: registration.email,
          password: registration.password,
          options: {
            data: {
              username: registration.username,
              display_name: `${registration.firstName} ${registration.lastName}`.trim(),
              first_name: registration.firstName,
              last_name: registration.lastName,
              country_code: registration.country.toUpperCase(),
              newsletter: registration.newsletter,
            },
            ...(typeof window !== "undefined" ? { emailRedirectTo: oauthCallbackUrl() } : {}),
          },
        });
        const mappedError = signUpError
          ? { message: signUpError.message, code: signUpError.code, status: signUpError.status }
          : null;
        if (mappedError) logSignupFailure(mappedError);
        const outcome = interpretSignupResult(data, mappedError);
        if (outcome.kind === "error" || outcome.kind === "existing_account") {
          return { ok: false, error: outcome.message };
        }
        if (outcome.kind === "needs_confirmation" && data.session) {
          await supabase.auth.signOut();
        }
        return { ok: true };
      },
    });
    if (ok) {
      rememberVerifyEmail(registration.email);
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user.email_confirmed_at) {
        navigate({ to: "/auth/onboarding" });
        return;
      }
      if (sessionData.session && !sessionData.session.user.email_confirmed_at) {
        await supabase.auth.signOut();
      }
      navigate({ to: "/auth/verify-email", search: { email: registration.email } });
    }
  };

  return (
    <PageShell className="pb-0">
      <AuthLayout
        width="wide"
        eyebrow="Create Account"
        title="Join GVRZE"
        description="Know Earth. Think Global. Build your explorer profile in under a minute."
        footer={
          <p>
            Already exploring?{" "}
            <Link to="/auth/login" search={{ redirect: undefined }} className="auth-link">
              Sign in
            </Link>
          </p>
        }
      >
        <Breadcrumb
          items={[{ label: "Home", to: "/" }, { label: "Create Account" }]}
          className="mb-6"
        />
        <form className="space-y-6" onSubmit={onSubmit} noValidate>
          {error ? <ValidationMessage>{error}</ValidationMessage> : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <AuthField
              id="firstName"
              label="First name"
              autoComplete="given-name"
              placeholder="Ada"
              value={values.firstName}
              onChange={(e) => onFirstNameChange(e.target.value)}
              onBlur={() => onNameBlur("firstName")}
              {...(errors.firstName ? { error: errors.firstName } : {})}
              required
            />
            <AuthField
              id="lastName"
              label="Last name"
              autoComplete="family-name"
              placeholder="Lovelace"
              value={values.lastName}
              onChange={(e) => onLastNameChange(e.target.value)}
              onBlur={() => onNameBlur("lastName")}
              {...(errors.lastName ? { error: errors.lastName } : {})}
              required
            />
            <AuthField
              id="username"
              label="Username"
              autoComplete="username"
              placeholder="atlas_ada"
              hint="Visible on leaderboards."
              value={values.username}
              onChange={(e) => update("username", e.target.value)}
              {...(errors.username ? { error: errors.username } : {})}
              required
            />
            <AuthField
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={values.email}
              onChange={(e) => update("email", e.target.value)}
              onBlur={onEmailBlur}
              {...(errors.email ? { error: errors.email } : {})}
              required
            />
          </div>

          <CountrySelect
            id="country"
            value={values.country}
            onChange={(code) => update("country", code)}
            {...(errors.country ? { error: errors.country } : {})}
            required
          />

          <div className="space-y-5">
            <PasswordField
              id="password"
              label="Password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={values.password}
              onChange={(e) => update("password", e.target.value)}
              {...(errors.password ? { error: errors.password } : {})}
              required
            />
            <PasswordStrengthMeter value={values.password} />
            <PasswordField
              id="confirmPassword"
              label="Confirm password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={values.confirmPassword}
              onChange={(e) => update("confirmPassword", e.target.value)}
              {...(errors.confirmPassword ? { error: errors.confirmPassword } : {})}
              required
            />
          </div>

          <div className="space-y-1 rounded-[16px] border border-[#E5E5EA] bg-[#F5F5F7] p-4">
            <AuthCheckbox
              id="acceptTerms"
              checked={values.acceptTerms}
              onChange={(e) => update("acceptTerms", e.target.checked)}
              {...(errors.acceptTerms ? { error: errors.acceptTerms } : {})}
              label={
                <>
                  I accept the{" "}
                  <Link to="/terms-of-service" className="auth-link">
                    Terms of Service
                  </Link>
                  .
                </>
              }
            />
            <AuthCheckbox
              id="acceptPrivacy"
              checked={values.acceptPrivacy}
              onChange={(e) => update("acceptPrivacy", e.target.checked)}
              {...(errors.acceptPrivacy ? { error: errors.acceptPrivacy } : {})}
              label={
                <>
                  I accept the{" "}
                  <Link to="/privacy-policy" className="auth-link">
                    Privacy Policy
                  </Link>
                  .
                </>
              }
            />
            <AuthCheckbox
              id="newsletter"
              checked={values.newsletter}
              onChange={(e) => update("newsletter", e.target.checked)}
              label="Send me new expeditions, seasons and world events (optional)."
            />
          </div>

          <AuthSubmitButton pending={state === "pending"} pendingLabel="Creating account">
            Create account
          </AuthSubmitButton>

          <AuthDivider />

          <div className="space-y-3">
            <SocialButton provider="google" />
            <SocialButton provider="apple" />
          </div>
        </form>
      </AuthLayout>
    </PageShell>
  );
}
