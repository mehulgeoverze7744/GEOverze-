/**
 * Guest order access token + lookup URLs (browser + server safe).
 */

export function readStoredGuestToken(orderId: string, orderNumber: string): string | null {
  if (typeof window === "undefined") return null;
  const byId = localStorage.getItem(`gstore_guest_order_${orderId}`)?.trim();
  if (byId) return byId;
  const byNumber = localStorage.getItem(`gstore_guest_${orderNumber}`)?.trim();
  return byNumber || null;
}

export function persistGuestToken(orderId: string, orderNumber: string, guestToken: string): void {
  if (typeof window === "undefined" || !guestToken.trim()) return;
  localStorage.setItem(`gstore_guest_${orderNumber}`, guestToken);
  localStorage.setItem(`gstore_guest_order_${orderId}`, guestToken);
}

/** Remove guest_token from the address bar after it has been captured (limits history/referrer exposure). */
export function scrubGuestTokenFromBrowserUrl(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has("guest_token")) return;
  url.searchParams.delete("guest_token");
  const search = url.searchParams.toString();
  const next = `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
  window.history.replaceState(window.history.state, "", next);
}

export function buildGuestOrderLookupUrl(input: {
  origin: string;
  orderNumber: string;
  guestToken?: string | null;
}): string {
  const origin = input.origin.replace(/\/$/, "");
  const params = new URLSearchParams({ order_number: input.orderNumber });
  if (input.guestToken?.trim()) {
    params.set("guest_token", input.guestToken.trim());
  }
  return `${origin}/geostore/order-lookup?${params.toString()}`;
}

export function buildGuestOrderConfirmationUrl(input: {
  origin: string;
  orderId: string;
  orderNumber: string;
  guestToken: string;
}): string {
  const origin = input.origin.replace(/\/$/, "");
  const params = new URLSearchParams({
    order_id: input.orderId,
    order_number: input.orderNumber,
    guest_token: input.guestToken,
  });
  return `${origin}/geostore/order-confirmation?${params.toString()}`;
}

export type GuestOrderEmailAccessBlock = {
  primaryUrl: string;
  lookupUrl: string;
  plainTextBlock: string;
  htmlBlock: string;
};

export function buildGuestOrderEmailAccessBlock(input: {
  origin: string;
  orderId: string;
  orderNumber: string;
  guestToken: string;
  escapeHtml: (value: string) => string;
}): GuestOrderEmailAccessBlock {
  const lookupUrl = buildGuestOrderLookupUrl({
    origin: input.origin,
    orderNumber: input.orderNumber,
    guestToken: input.guestToken,
  });
  const confirmationUrl = buildGuestOrderConfirmationUrl({
    origin: input.origin,
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    guestToken: input.guestToken,
  });
  const plainTextBlock = [
    "Track your guest order",
    `Order number: ${input.orderNumber}`,
    `Order access token: ${input.guestToken}`,
    `Open order lookup: ${lookupUrl}`,
    `View confirmation: ${confirmationUrl}`,
    "You will need both your order number and access token on the order lookup page.",
  ].join("\n");
  const htmlBlock = `
    <p><strong>Track your order without an account</strong></p>
    <p>Order number: <strong>${input.escapeHtml(input.orderNumber)}</strong><br/>
    Order access token: <strong style="font-family:monospace">${input.escapeHtml(input.guestToken)}</strong></p>
    <p>
      <a href="${lookupUrl}">Track my order</a> ·
      <a href="${confirmationUrl}">View confirmation</a>
    </p>
    <p style="color:#555;font-size:13px">Save this token — order lookup requires your order number and this access token together.</p>
  `;
  return {
    primaryUrl: confirmationUrl,
    lookupUrl,
    plainTextBlock,
    htmlBlock,
  };
}