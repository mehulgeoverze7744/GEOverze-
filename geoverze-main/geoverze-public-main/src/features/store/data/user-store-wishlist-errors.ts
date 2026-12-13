/** PostgREST / Supabase errors when `public.user_store_wishlist` is not deployed. */
export function isMissingUserStoreWishlistTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: string; message?: string; details?: string };
  const haystack = `${record.code ?? ""} ${record.message ?? ""} ${record.details ?? ""}`.toLowerCase();
  return (
    haystack.includes("user_store_wishlist") ||
    haystack.includes("pgrst205") ||
    haystack.includes("schema cache")
  );
}