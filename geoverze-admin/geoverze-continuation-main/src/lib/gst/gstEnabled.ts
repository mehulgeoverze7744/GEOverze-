/**
 * Temporary GST kill-switch. Admin must show the amount actually collected.
 *
 * Server/source of truth: GST_ENABLED=true to re-enable.
 * Frontend-only VITE_GST_ENABLED cannot enable GST on its own.
 * Default is false.
 */

function readServerGstFlag(): string | undefined {
  if (typeof process === "undefined" || !process.env) return undefined;
  return process.env["GST_ENABLED"];
}

export function parseGstEnabledFlag(value: string | undefined | null): boolean {
  return String(value ?? "").trim().toLowerCase() === "true";
}

export function gstEnabled(): boolean {
  return parseGstEnabledFlag(readServerGstFlag());
}

export function gstUiEnabled(): boolean {
  return gstEnabled();
}
