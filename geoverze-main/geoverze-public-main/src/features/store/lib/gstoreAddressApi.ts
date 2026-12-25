import { supabase } from "@/lib/supabase/client";

import {
  EMPTY_GSTORE_ADDRESS,
  GSTORE_ADDRESS_COUNTRY,
  normalizeGstoreAddress,
  type GstoreAddressValues,
} from "./gstoreAddressForm";

export type GstoreSavedAddressRecord = GstoreAddressValues & { id: string };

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

type AddressRow = {
  id: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
};

function rowToValues(row: AddressRow): GstoreSavedAddressRecord {
  return {
    id: row.id,
    recipientName: row.recipient_name ?? "",
    phone: row.phone ?? "",
    line1: row.line1 ?? "",
    line2: row.line2 ?? "",
    city: row.city ?? "",
    state: row.state ?? "",
    pincode: row.pincode ?? "",
    country: row.country || GSTORE_ADDRESS_COUNTRY,
  };
}

export async function fetchGstoreSavedAddress(
  userId: string,
): Promise<GstoreSavedAddressRecord | null> {
  const { data, error } = await addressesTable()
    .select("id, recipient_name, phone, line1, line2, city, state, pincode, country")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToValues(data as AddressRow) : null;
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

export async function saveGstoreSavedAddress(
  userId: string,
  values: GstoreAddressValues,
  existingId?: string | null,
): Promise<GstoreSavedAddressRecord> {
  const next = normalizeGstoreAddress(values);
  const payload = {
    user_id: userId,
    recipient_name: next.recipientName,
    phone: next.phone,
    line1: next.line1,
    line2: next.line2,
    city: next.city,
    state: next.state,
    pincode: next.pincode,
    country: GSTORE_ADDRESS_COUNTRY,
    is_default: true,
    updated_at: new Date().toISOString(),
  };

  let resolvedId = existingId ?? null;
  if (!resolvedId) {
    const { data: defaultRow } = await addressesTable()
      .select("id")
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();
    if (defaultRow?.id) resolvedId = defaultRow.id as string;
  }

  if (resolvedId) {
    const { data, error } = await addressesTable()
      .update(payload)
      .eq("id", resolvedId)
      .eq("user_id", userId)
      .select("id, recipient_name, phone, line1, line2, city, state, pincode, country")
      .single();
    if (error) throw error;
    return rowToValues(data as AddressRow);
  }

  const { data, error } = await addressesTable()
    .insert(payload)
    .select("id, recipient_name, phone, line1, line2, city, state, pincode, country")
    .single();
  if (error) throw error;
  return rowToValues(data as AddressRow);
}
