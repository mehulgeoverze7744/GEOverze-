import { createServerFn } from "@tanstack/react-start";

import {
  collectErrors,
  signupSchema,
  type FieldErrors,
  type SignupValues,
} from "@/features/auth/lib/schemas";

export type ValidateSignupRegistrationResult =
  { ok: true; data: SignupValues } | { ok: false; errors: FieldErrors<SignupValues> };

/**
 * Server-side gate for manual email registration. Call before Supabase signUp so
 * invalid metadata cannot rely on frontend-only checks.
 */
export const validateSignupRegistrationFn = createServerFn({ method: "POST" })
  .validator((raw: unknown) => raw)
  .handler(async ({ data }): Promise<ValidateSignupRegistrationResult> => {
    const parsed = signupSchema.safeParse(data);
    if (!parsed.success) {
      return { ok: false, errors: collectErrors<SignupValues>(parsed.error) };
    }
    return { ok: true, data: parsed.data };
  });
