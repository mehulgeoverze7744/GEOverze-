import { gstoreAccountView } from "@/features/store/lib/gstoreAccountView";
import { useAuthStore } from "@/stores/authStore";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import { StorefrontNav } from "../storefront/StorefrontNav";
import { GstoreAccountScreen } from "./GstoreAccountScreen";
import { GstoreMyAccountScreen } from "./GstoreMyAccountScreen";

/**
 * Gstore account entry. Waits for the Supabase session mirror before
 * choosing the guest form or the logged-in My Account page.
 */
export function GstoreAccountGate() {
  const status = useAuthStore((s) => s.status);
  const view = gstoreAccountView(status);

  if (view === "loading") {
    return (
      <div id="gvrze-storefront" className="gvrze-gstore-account">
        <StorefrontNav variant="solid" chrome="account" />
        <main className="gstore-account-main" aria-busy="true" aria-live="polite" />
      </div>
    );
  }

  if (view === "account") return <GstoreMyAccountScreen />;
  return <GstoreAccountScreen />;
}
