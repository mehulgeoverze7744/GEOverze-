/**
 * Zod schemas for every auth form. One module so validation rules stay
 * identical between screens and can be reused server-side later.
 */
import { z } from "zod";

import { isPasswordValid } from "./password";
import {
  isValidPersonName,
  isValidRegistrationEmail,
  PERSON_NAME_ERROR,
  REGISTRATION_EMAIL_ERROR,
  trimPersonName,
} from "./registrationFields";

const registrationEmail = z
  .string()
  .trim()
  .min(1, { message: REGISTRATION_EMAIL_ERROR })
  .max(255, { message: REGISTRATION_EMAIL_ERROR })
  .refine((value) => isValidRegistrationEmail(value), { message: REGISTRATION_EMAIL_ERROR });

const email = registrationEmail;

const personName = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, { message: requiredMessage })
    .max(60, { message: PERSON_NAME_ERROR })
    .transform(trimPersonName)
    .refine((value) => isValidPersonName(value), { message: PERSON_NAME_ERROR });

const strongPassword = z
  .string()
  .min(1, { message: "Password is required" })
  .max(72, { message: "Password is too long" })
  .refine(isPasswordValid, { message: "Password does not meet all requirements" });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Email is required" })
    .email({ message: "Enter a valid email address" })
    .max(255, { message: "Email is too long" }),
  password: z.string().min(1, { message: "Password is required" }),
  remember: z.boolean(),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    firstName: personName(PERSON_NAME_ERROR),
    lastName: personName(PERSON_NAME_ERROR),
    username: z
      .string()
      .trim()
      .min(3, { message: "Username must be at least 3 characters" })
      .max(24, { message: "Username must be under 24 characters" })
      .regex(/^[a-zA-Z0-9_]+$/, { message: "Letters, numbers and underscores only" }),
    email,
    password: strongPassword,
    confirmPassword: z.string().min(1, { message: "Confirm your password" }),
    country: z.string().min(1, { message: "Select your country" }),
    acceptTerms: z
      .boolean()
      .refine((value) => value === true, { message: "You must accept the Terms of Service" }),
    acceptPrivacy: z
      .boolean()
      .refine((value) => value === true, { message: "You must accept the Privacy Policy" }),
    newsletter: z.boolean(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type SignupValues = z.infer<typeof signupSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: strongPassword,
    confirmPassword: z.string().min(1, { message: "Confirm your password" }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

/** Field-keyed error map produced from a failed parse. */
export type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

export function collectErrors<T>(error: z.ZodError): FieldErrors<T> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !result[key]) result[key] = issue.message;
  }
  return result as FieldErrors<T>;
}
