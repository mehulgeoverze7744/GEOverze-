/**
 * Validation for the Gstore guest account form (name, email, optional phone).
 * Email account creation itself still uses the existing password-based signup.
 */

export type GstoreAccountFormValues = {
  name: string;
  email: string;
  phone: string;
};

export type GstoreAccountFormErrors = Partial<Record<keyof GstoreAccountFormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,18}[0-9]$/;

export function normalizeGstoreAccountForm(
  values: GstoreAccountFormValues,
): GstoreAccountFormValues {
  return {
    name: values.name.trim().replace(/\s+/g, " "),
    email: values.email.trim(),
    phone: values.phone.trim(),
  };
}

export function validateGstoreAccountForm(
  values: GstoreAccountFormValues,
): GstoreAccountFormErrors {
  const next = normalizeGstoreAccountForm(values);
  const errors: GstoreAccountFormErrors = {};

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
    const digits = next.phone.replace(/\D/g, "");
    if (!PHONE_PATTERN.test(next.phone) || digits.length < 8 || digits.length > 15) {
      errors.phone = "Enter a valid phone number, or leave this field blank";
    }
  }

  return errors;
}

export function gstoreAccountFormIsValid(errors: GstoreAccountFormErrors): boolean {
  return !errors.name && !errors.email && !errors.phone;
}
