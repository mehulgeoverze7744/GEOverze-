import { Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { signOut } from "@/lib/supabase/auth-sync";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import { StorefrontNav } from "../storefront/StorefrontNav";

const ACCOUNT_LINKS = [
  { label: "MY PROFILE", to: "/gstore/account/profile" },
  { label: "ORDERS", to: "/gstore/orders" },
  { label: "ADDRESSES\n& PAYMENT", to: "/gstore/account/addresses" },
  { label: "WISHLIST", to: "/gstore/wishlist" },
  { label: "REWARDS", to: "/gstore/rewards" },
] as const;

/** Logged-in Gstore account landing page. */
export function GstoreMyAccountScreen() {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const logoutLock = useRef(false);

  const onLogout = async () => {
    if (logoutLock.current || loggingOut) return;
    logoutLock.current = true;
    setLoggingOut(true);
    try {
      await signOut();
      await navigate({ to: "/gstore/account", replace: true });
    } finally {
      logoutLock.current = false;
      setLoggingOut(false);
    }
  };

  return (
    <div id="gvrze-storefront" className="gvrze-gstore-account">
      <StorefrontNav variant="solid" chrome="account" />
      <main className="gstore-account-main">
        <div className="gstore-account-panel">
          <h1 className="gstore-account-title">My Account</h1>
          <nav className="gstore-account-menu" aria-label="My Account">
            {ACCOUNT_LINKS.map((item) =>
              item.to ? (
                <Link key={item.label} to={item.to} className="gstore-account-menu-btn">
                  {item.label}
                </Link>
              ) : (
                <button key={item.label} type="button" className="gstore-account-menu-btn">
                  {item.label}
                </button>
              ),
            )}
          </nav>
          <button
            type="button"
            className="gstore-account-logout"
            onClick={() => void onLogout()}
            disabled={loggingOut}
          >
            {loggingOut ? "LOGGING OUT" : "LOGOUT"}
          </button>
        </div>
      </main>
    </div>
  );
}
