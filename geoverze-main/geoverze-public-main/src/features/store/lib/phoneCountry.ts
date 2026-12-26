/** Country calling codes for Gstore profile / address phone fields. */

export type PhoneCountry = {
  iso: string;
  name: string;
  flag: string;
  dial: string;
};

export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  { iso: "IN", name: "India", flag: "🇮🇳", dial: "91" },
  { iso: "US", name: "United States", flag: "🇺🇸", dial: "1" },
  { iso: "GB", name: "United Kingdom", flag: "🇬🇧", dial: "44" },
  { iso: "AE", name: "United Arab Emirates", flag: "🇦🇪", dial: "971" },
  { iso: "AU", name: "Australia", flag: "🇦🇺", dial: "61" },
  { iso: "BD", name: "Bangladesh", flag: "🇧🇩", dial: "880" },
  { iso: "CA", name: "Canada", flag: "🇨🇦", dial: "1" },
  { iso: "DE", name: "Germany", flag: "🇩🇪", dial: "49" },
  { iso: "FR", name: "France", flag: "🇫🇷", dial: "33" },
  { iso: "ID", name: "Indonesia", flag: "🇮🇩", dial: "62" },
  { iso: "IT", name: "Italy", flag: "🇮🇹", dial: "39" },
  { iso: "JP", name: "Japan", flag: "🇯🇵", dial: "81" },
  { iso: "MY", name: "Malaysia", flag: "🇲🇾", dial: "60" },
  { iso: "NG", name: "Nigeria", flag: "🇳🇬", dial: "234" },
  { iso: "NL", name: "Netherlands", flag: "🇳🇱", dial: "31" },
  { iso: "NP", name: "Nepal", flag: "🇳🇵", dial: "977" },
  { iso: "PK", name: "Pakistan", flag: "🇵🇰", dial: "92" },
  { iso: "SA", name: "Saudi Arabia", flag: "🇸🇦", dial: "966" },
  { iso: "SG", name: "Singapore", flag: "🇸🇬", dial: "65" },
  { iso: "LK", name: "Sri Lanka", flag: "🇱🇰", dial: "94" },
  { iso: "ZA", name: "South Africa", flag: "🇿🇦", dial: "27" },
] as const;

export const DEFAULT_PHONE_COUNTRY: PhoneCountry = PHONE_COUNTRIES[0]!;

export const NATIONAL_PHONE_DIGITS = 10;

export function phoneCountryByIso(iso: string): PhoneCountry {
  return PHONE_COUNTRIES.find((row) => row.iso === iso) ?? DEFAULT_PHONE_COUNTRY;
}

export function nationalPhoneDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, NATIONAL_PHONE_DIGITS);
}

export type ParsedPhone = {
  iso: string;
  dial: string;
  national: string;
};

export function parseStoredPhone(value: string): ParsedPhone {
  const trimmed = value.trim();
  if (!trimmed) {
    return { iso: DEFAULT_PHONE_COUNTRY.iso, dial: DEFAULT_PHONE_COUNTRY.dial, national: "" };
  }
  const digits = trimmed.replace(/\D/g, "");
  const explicitInternational = trimmed.startsWith("+");

  if (!explicitInternational && digits.length === NATIONAL_PHONE_DIGITS) {
    return {
      iso: DEFAULT_PHONE_COUNTRY.iso,
      dial: DEFAULT_PHONE_COUNTRY.dial,
      national: digits,
    };
  }

  const sorted = [...PHONE_COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
  for (const country of sorted) {
    if (!digits.startsWith(country.dial)) continue;
    const national = digits.slice(country.dial.length);
    if (national.length === NATIONAL_PHONE_DIGITS) {
      return { iso: country.iso, dial: country.dial, national };
    }
  }

  return {
    iso: DEFAULT_PHONE_COUNTRY.iso,
    dial: DEFAULT_PHONE_COUNTRY.dial,
    national: digits.slice(0, NATIONAL_PHONE_DIGITS),
  };
}

export function formatInternationalPhone(iso: string, national: string): string {
  const country = phoneCountryByIso(iso);
  const local = nationalPhoneDigits(national);
  if (!local) return "";
  return `+${country.dial} ${local}`;
}

export function isValidNationalPhone(national: string): boolean {
  return nationalPhoneDigits(national).length === NATIONAL_PHONE_DIGITS;
}