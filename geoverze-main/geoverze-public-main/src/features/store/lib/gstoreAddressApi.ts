import { supabase } from "@/lib/supabase/client";

import {
  EMPTY_GSTORE_ADDRESS,
  GSTORE_ADDRESS_COUNTRY,
  normalizeGstoreAddress,
  type GstoreAddressValues,
} from "./gstoreAddressForm";

export type GstoreSavedAddressRecord = GstoreAddressValues & {
  id: string;
  isDefault: boolean;
};

function addressesTable() {
  return supabase.from("gstore_saved_addresses");
}

function ordersTable() {
  return supabase.from("gstore_orders" as never);
}

export function isMissingGstoreSavedAddressTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: string; message?: string; details?: string };
  const haystack = `${record.code ?? ""} ${record.message ?? ""} ${record.details ?? ""}`.toLowerCase();
  return (
    haystack.includes("gstore_saved_addresses") ||
    haystack.includes("pgrst205") ||
    haystack.includes("schema cache")
  );
}

const ADDRESS_SELECT_FULL =
  "id, recipient_name, phone, line1, line2, landmark, city, state, pincode, country, address_type, is_default";
const ADDRESS_SELECT_CORE =
  "id, recipient_name, phone, line1, line2, city, state, pincode, country, is_default";

type AddressRow = {
  id: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  address_type?: string | null;
  is_default?: boolean | null;
};

function rowToValues(row: AddressRow): GstoreSavedAddressRecord {
  const addressType = (row.address_type ?? "home").toLowerCase();
  return {
    id: row.id,
    recipientName: row.recipient_name ?? "",
    phone: row.phone ?? "",
    line1: row.line1 ?? "",
    line2: row.line2 ?? "",
    landmark: row.landmark ?? "",
    city: row.city ?? "",
    state: row.state ?? "",
    pincode: row.pincode ?? "",
    country: row.country || GSTORE_ADDRESS_COUNTRY,
    addressType: addressType === "work" || addressType === "other" ? addressType : "home",
    isDefault: Boolean(row.is_default),
  };
}

function isMissingAddressColumnError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: string; message?: string; details?: string };
  const haystack = `${record.code ?? ""} ${record.message ?? ""} ${record.details ?? ""}`.toLowerCase();
  return haystack.includes("landmark") || haystack.includes("address_type");
}

export async function fetchGstoreSavedAddresses(userId: string): Promise<GstoreSavedAddressRecord[]> {
  const run = (select: string) =>
    addressesTable()
      .select(select)
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("updated_at", { ascending: false });

  const full = await run(ADDRESS_SELECT_FULL);
  if (full.error && isMissingAddressColumnError(full.error)) {
    const core = await run(ADDRESS_SELECT_CORE);
    if (core.error) throw core.error;
    return (core.data as AddressRow[] | null)?.map(rowToValues) ?? [];
  }
  if (full.error) throw full.error;
  return (full.data as AddressRow[] | null)?.map(rowToValues) ?? [];
}

export async function fetchGstoreSavedAddress(
  userId: string,
): Promise<GstoreSavedAddressRecord | null> {
  const rows = await fetchGstoreSavedAddresses(userId);
  return rows[0] ?? null;
}

export async function fetchLatestGstoreOrderAddress(
  userId: string,
): Promise<GstoreAddressValues | null> {
  const { data, error } = await ordersTable()
    .select(
      "shipping_name, customer_phone, shipping_line1, shipping_line2, shipping_city, shipping_state, shipping_pincode, shipping_country",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  if (!data) return null;
  const row = data as {
    shipping_name: string | null;
    customer_phone: string | null;
    shipping_line1: string | null;
    shipping_line2: string | null;
    shipping_city: string | null;
    shipping_state: string | null;
    shipping_pincode: string | null;
    shipping_country: string | null;
  };
  const values = normalizeGstoreAddress({
    ...EMPTY_GSTORE_ADDRESS,
    recipientName: row.shipping_name ?? "",
    phone: row.customer_phone ?? "",
    line1: row.shipping_line1 ?? "",
    line2: row.shipping_line2 ?? "",
    city: row.shipping_city ?? "",
    state: row.shipping_state || EMPTY_GSTORE_ADDRESS.state,
    pincode: row.shipping_pincode ?? "",
    country: GSTORE_ADDRESS_COUNTRY,
  });
  if (!values.line1 && !values.city && !values.pincode) return null;
  return values;
}

async function unsetOtherDefaults(userId: string, keepId?: string | null) {
  let query = addressesTable().update({ is_default: false, updated_at: new Date().toISOString() }).eq("user_id", userId);
  if (keepId) query = query.neq("id", keepId);
  const { error } = await query;
  if (error) throw error;
}

function payloadFromValues(
  userId: string,
  values: GstoreAddressValues,
  isDefault: boolean,
) {
  const next = normalizeGstoreAddress(values);
  return {
    user_id: userId,
    recipient_name: next.recipientName,
    phone: next.phone,
    line1: next.line1,
    line2: next.line2,
    landmark: next.landmark,
    city: next.city,
    state: next.state,
    pincode: next.pincode,
    country: GSTORE_ADDRESS_COUNTRY,
    address_type: next.addressType,
    is_default: isDefault,
    updated_at: new Date().toISOString(),
  };
}

function corePayload(payload: ReturnType<typeof payloadFromValues>) {
  const { landmark: _landmark, address_type: _addressType, ...rest } = payload;
  return rest;
}

export async function saveGstoreSavedAddress(
  userId: string,
  values: GstoreAddressValues,
  options?: { existingId?: string | null; makeDefault?: boolean },
): Promise<GstoreSavedAddressRecord> {
  const existingId = options?.existingId ?? null;
  const existingRows = await fetchGstoreSavedAddresses(userId);
  const makeDefault = existingRows.length === 0 ? true : Boolean(options?.makeDefault);

  if (makeDefault) {
    await unsetOtherDefaults(userId, existingId);
  }

  const payload = payloadFromValues(userId, values, makeDefault);
  const write = async (body: typeof payload | ReturnType<typeof corePayload>, select: string) => {
    if (existingId) {
      return addressesTable()
        .update(body)
        .eq("id", existingId)
        .eq("user_id", userId)
        .select(select)
        .single();
    }
    return addressesTable().insert(body).select(select).single();
  };

  let result = await write(payload, ADDRESS_SELECT_FULL);
  if (result.error && isMissingAddressColumnError(result.error)) {
    result = await write(corePayload(payload), ADDRESS_SELECT_CORE);
  }
  if (result.error) throw result.error;
  return rowToValues(result.data as AddressRow);
}

export async function setGstoreDefaultAddress(userId: string, addressId: string): Promise<void> {
  await unsetOtherDefaults(userId, addressId);
  const { error } = await addressesTable()
    .update({ is_default: true, updated_at: new Date().toISOString() })
    .eq("id", addressId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteGstoreSavedAddress(userId: string, addressId: string): Promise<void> {
  const remaining = await fetchGstoreSavedAddresses(userId);
  const target = remaining.find((row) => row.id === addressId);
  const { error } = await addressesTable().delete().eq("id", addressId).eq("user_id", userId);
  if (error) throw error;
  if (target?.isDefault) {
    const nextDefault = remaining.find((row) => row.id !== addressId);
    if (nextDefault) await setGstoreDefaultAddress(userId, nextDefault.id);
  }
}

export function checkoutFormFromAddress(address: GstoreAddressValues): {
  shippingName: string;
  customerPhone: string;
  shippingLine1: string;
  shippingLine2: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
} {
  const next = normalizeGstoreAddress(address);
  return {
    shippingName: next.recipientName,
    customerPhone: next.phoneNational || next.phone.replace(/\D/g, "").slice(-10),
    shippingLine1: next.line1,
    shippingLine2: [next.line2, next.landmark].filter(Boolean).join(", "),
    shippingCity: next.city,
    shippingState: next.state,
    shippingPincode: next.pincode,
  };
}
