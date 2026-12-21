/**
 * Temporary GST kill-switch for the GVRZE storefront and billing stack.
 *
 * GST is not collected, calculated, displayed, or added to checkout until
 * this flag is explicitly enabled on the SERVER:
 *
 *   GST_ENABLED=true
 *
 * Default is false. Frontend-only env (including VITE_GST_ENABLED) cannot
 * enable GST — payable amounts are always computed server-side from this
 * function's server read of GST_ENABLED.
 *
 * To reintroduce GST later: set GST_ENABLED=true on the storefront server
 * (and rebuild admin if you need GST rows in admin UI). Do not rebuild the
 * pricing architecture; existing extract/add helpers remain dormant here.
 */

function readServerGstFlag(): string | undefined {
  if (typeof process === "undefined" || !process.env) return undefined;
  return process.env["GST_ENABLED"];
}

export function parseGstEnabledFlag(value: string | undefined | null): boolean {
  return String(value ?? "").trim().toLowerCase() === "true";
}

/** Server-side source of truth. Defaults to false when unset. */
export function gstEnabled(): boolean {
  return parseGstEnabledFlag(readServerGstFlag());
}

/** Customer/admin GST labels and breakdowns. Follows the same server flag. */
export function gstUiEnabled(): boolean {
  return gstEnabled();
}
