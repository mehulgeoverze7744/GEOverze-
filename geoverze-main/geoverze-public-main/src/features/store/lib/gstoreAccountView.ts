import type { AuthStatus } from "@/stores/authStore";

export type GstoreAccountView = "loading" | "guest" | "account";

/** Choose the Gstore account screen only after the session is known. */
export function gstoreAccountView(status: AuthStatus): GstoreAccountView {
  if (status === "unknown") return "loading";
  if (status === "signed-in") return "account";
  return "guest";
}
