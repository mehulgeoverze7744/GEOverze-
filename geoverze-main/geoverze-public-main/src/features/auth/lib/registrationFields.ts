/**
 * Shared signup field rules for client Zod schemas and server registration validation.
 */

/** Letters only (Unicode Letter); no spaces, digits, or symbols. */
export const PERSON_NAME_LETTERS_ONLY = /^\p{L}+$/u;

export const PERSON_NAME_ERROR = "Please enter letters only." as const;
export const REGISTRATION_EMAIL_ERROR = "Please enter a valid email address." as const;

export function trimPersonName(value: string): string {
  return value.trim();
}

export function isValidPersonName(value: string): boolean {
  const trimmed = trimPersonName(value);
  if (!trimmed) return false;
  if (/\s/.test(value)) return false;
  return PERSON_NAME_LETTERS_ONLY.test(trimmed);
}

/** Field-level error for names, or undefined when valid (empty is not invalid until required). */
export function personNameFieldError(value: string, required = false): string | undefined {
  const trimmed = trimPersonName(value);
  if (!trimmed) return required ? PERSON_NAME_ERROR : undefined;
  if (!isValidPersonName(value)) return PERSON_NAME_ERROR;
  return undefined;
}

export function isValidRegistrationEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 255) return false;
  if (/\s/.test(trimmed)) return false;
  if ((trimmed.match(/@/g) ?? []).length !== 1) return false;
  const [local, domain] = trimmed.split("@");
  if (!local || !domain) return false;
  if (!domain.includes(".")) return false;
  const domainParts = domain.split(".");
  if (domainParts.some((part) => !part)) return false;
  const tld = domainParts[domainParts.length - 1] ?? "";
  if (tld.length < 2) return false;
  if (local.startsWith(".") || local.endsWith(".")) return false;
  if (domain.startsWith(".") || domain.endsWith(".")) return false;
  return true;
}

export function registrationEmailFieldError(value: string, required = false): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return required ? REGISTRATION_EMAIL_ERROR : undefined;
  if (!isValidRegistrationEmail(value)) return REGISTRATION_EMAIL_ERROR;
  return undefined;
}
