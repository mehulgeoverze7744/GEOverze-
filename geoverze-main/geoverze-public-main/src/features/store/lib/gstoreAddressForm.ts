/**
 * Validation and formatting for the Gstore My Address form.
 * Maps to public.gstore_saved_addresses (Indian delivery only).
 */

import {
  formatGstoreProfilePhone,
  indianMobileDigits,
} from "./gstoreProfileForm.ts";

export const GSTORE_ADDRESS_COUNTRY = "India";

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export type GstoreAddressValues = {
  recipientName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
};

export type GstoreAddressErrors = Partial<Record<keyof GstoreAddressValues, string>>;

const INDIAN_PIN = /^[1-9][0-9]{5}$/;
const INDIAN_MOBILE = /^[6-9][0-9]{9}$/;

export const EMPTY_GSTORE_ADDRESS: GstoreAddressValues = {
  recipientName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "Maharashtra",
  pincode: "",
  country: GSTORE_ADDRESS_COUNTRY,
};

export function normalizeGstoreAddress(values: GstoreAddressValues): GstoreAddressValues {
  return {
    recipientName: values.recipientName.trim().replace(/\s+/g, " "),
    phone: formatGstoreProfilePhone(values.phone),
    line1: values.line1.trim().replace(/\s+/g, " "),
    line2: values.line2.trim().replace(/\s+/g, " "),
    city: values.city.trim().replace(/\s+/g, " "),
    state: values.state.trim(),
    pincode: values.pincode.replace(/\s+/g, ""),
    country: GSTORE_ADDRESS_COUNTRY,
  };
}

export function validateGstoreAddress(values: GstoreAddressValues): GstoreAddressErrors {
  const next = normalizeGstoreAddress(values);
  const errors: GstoreAddressErrors = {};

  if (!next.recipientName) errors.recipientName = "Recipient name is required";
  else if (next.recipientName.length > 80) errors.recipientName = "Name must be under 80 characters";

  const local = indianMobileDigits(next.phone);
  if (!next.phone) errors.phone = "Phone is required";
  else if (!local || !INDIAN_MOBILE.test(local)) {
    errors.phone = "Enter a valid 10-digit Indian mobile number";
  }

  if (!next.line1) errors.line1 = "Address line 1 is required";
  else if (next.line1.length > 300) errors.line1 = "Address line 1 is too long";

  if (next.line2.length > 300) errors.line2 = "Address line 2 is too long";

  if (!next.city) errors.city = "City is required";
  if (!next.state) errors.state = "State is required";
  else if (!(INDIAN_STATES as readonly string[]).includes(next.state)) {
    errors.state = "Select an Indian state or union territory";
  }

  if (!INDIAN_PIN.test(next.pincode)) {
    errors.pincode = "Enter a valid 6-digit Indian PIN code";
  }

  return errors;
}

export function gstoreAddressIsValid(errors: GstoreAddressErrors): boolean {
  return !Object.values(errors).some(Boolean);
}

export function gstoreAddressIsBlank(values: GstoreAddressValues): boolean {
  const next = normalizeGstoreAddress(values);
  return !next.recipientName && !next.phone && !next.line1 && !next.city && !next.pincode;
}

export function formatGstoreAddressSummary(values: GstoreAddressValues): string {
  const next = normalizeGstoreAddress(values);
  const parts = [
    next.line1,
    next.line2,
    [next.city, next.state, next.pincode].filter(Boolean).join(", "),
    next.country,
  ].filter(Boolean);
  return parts.join(", ");
}

export function gstoreAddressChanged(
  original: GstoreAddressValues,
  next: GstoreAddressValues,
): boolean {
  const from = normalizeGstoreAddress(original);
  const to = normalizeGstoreAddress(next);
  return (
    from.recipientName !== to.recipientName ||
    from.phone !== to.phone ||
    from.line1 !== to.line1 ||
    from.line2 !== to.line2 ||
    from.city !== to.city ||
    from.state !== to.state ||
    from.pincode !== to.pincode
  );
}
