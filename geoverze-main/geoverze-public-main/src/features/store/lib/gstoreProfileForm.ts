/**
 * Validation and change detection for the Gstore My Profile form.
 * Name maps to public.profiles.display_name. Email is the Supabase auth email.
 * Phone is optional contact data stored on the existing auth user metadata.
 */

import {
  DEFAULT_PHONE_COUNTRY,
  formatInternationalPhone,
  isValidNationalPhone,
  nationalPhoneDigits,
  parseStoredPhone,
  phoneCountryByIso,
} from "./phoneCountry.ts";

export type GstoreProfileValues = {
  name: string;
  phone: string;
  email: string;
  phoneIso?: string;
  phoneNational?: string;
};

export type GstoreProfileErrors = Partial<Record<"name" | "phone" | "email", string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function indianMobileDigits(phone: string): string | null {
  const parsed = parseStoredPhone(phone);
  if (parsed.dial === "91" && parsed.national.length === 10) return parsed.national;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 10) return digits;
  return null;
}

export function formatGstoreProfilePhone(phone: string, iso?: string): string {
  const trimmed = phone.trim();
  if (!trimmed && !iso) return "";
  const parsed = parseStoredPhone(trimmed);
  const countryIso = iso ?? parsed.iso;
  const national = parsed.national || nationalPhoneDigits(trimmed);
  return formatInternationalPhone(countryIso, national);
}

export function phoneFromAuthUser(user: {
  phone?: string | null;
  user_metadata?: Record<string, unknown> | null;
} | null | undefined): string {
  const meta = user?.user_metadata;
  const fromMeta = typeof meta?.["phone"] === "string" ? meta["phone"] : "";
  const fromAuth = user?.phone ?? "";
  return formatGstoreProfilePhone(fromMeta || fromAuth);
}

export function splitGstoreProfilePhone(phone: string): { iso: string; national: string } {
  const parsed = parseStoredPhone(phone);
  return { iso: parsed.iso, national: parsed.national };
}

function nationalFromProfile(values: GstoreProfileValues): string {
  if (values.phoneNational && values.phoneNational.length > 0) {
    return nationalPhoneDigits(values.phoneNational);
  }
  return splitGstoreProfilePhone(values.phone).national;
}

export function normalizeGstoreProfileForm(values: GstoreProfileValues): GstoreProfileValues {
  const iso = values.phoneIso ?? splitGstoreProfilePhone(values.phone).iso;
  const national = nationalFromProfile(values);
  return {
    name: values.name.trim().replace(/\s+/g, " "),
    phone: formatInternationalPhone(iso, national),
    email: values.email.trim(),
    phoneIso: phoneCountryByIso(iso).iso,
    phoneNational: national,
  };
}

export function validateGstoreProfileForm(values: GstoreProfileValues): GstoreProfileErrors {
  const next = normalizeGstoreProfileForm(values);
  const errors: GstoreProfileErrors = {};

  if (!next.name) {
    errors.name = "Name is required";
  } else if (next.name.length > 80) {
    errors.name = "Name must be under 80 characters";
  }

  if (!next.email) {
    errors.email = "Email is required";
  } else if (next.email.length > 255) {
    errors.email = "Email is too long";
  } else if (!EMAIL_PATTERN.test(next.email)) {
    errors.email = "Enter a valid email address";
  }

  if (next.phoneNational) {
    if (!isValidNationalPhone(next.phoneNational)) {
      errors.phone = "Enter a 10-digit national number without the country code";
    }
  }

  return errors;
}

export function gstoreProfileFormIsValid(errors: GstoreProfileErrors): boolean {
  return !errors.name && !errors.email && !errors.phone;
}

export function gstoreProfileChanges(
  original: GstoreProfileValues,
  next: GstoreProfileValues,
): Partial<GstoreProfileValues> {
  const from = normalizeGstoreProfileForm(original);
  const to = normalizeGstoreProfileForm(next);
  const changes: Partial<GstoreProfileValues> = {};
  if (from.name !== to.name) changes.name = to.name;
  if (from.phone !== to.phone) changes.phone = to.phone;
  if (from.email.toLowerCase() !== to.email.toLowerCase()) changes.email = to.email;
  return changes;
}

export { DEFAULT_PHONE_COUNTRY };