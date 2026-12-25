/**
 * Validation and change detection for the Gstore My Profile form.
 * Name maps to public.profiles.display_name. Email is the Supabase auth email.
 * Phone is optional contact data stored on the existing auth user metadata.
 */

export type GstoreProfileValues = {
  name: string;
  phone: string;
  email: string;
};

export type GstoreProfileErrors = Partial<Record<keyof GstoreProfileValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE = /^[6-9][0-9]{9}$/;

export function indianMobileDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 10) return digits;
  return null;
}

export function formatGstoreProfilePhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return "";
  const local = indianMobileDigits(trimmed);
  if (local && INDIAN_MOBILE.test(local)) return `+91 ${local}`;
  return trimmed;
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

export function normalizeGstoreProfileForm(values: GstoreProfileValues): GstoreProfileValues {
  return {
    name: values.name.trim().replace(/\s+/g, " "),
    phone: formatGstoreProfilePhone(values.phone),
    email: values.email.trim(),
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

  if (next.phone) {
    const local = indianMobileDigits(next.phone);
    if (!local || !INDIAN_MOBILE.test(local)) {
      errors.phone = "Enter a valid 10-digit Indian mobile number, or leave this field blank";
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
