import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useId, useState } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";

import {
  GSTORE_MENU_ACCOUNT,
  GSTORE_MENU_ACCOUNT_LINKS,
  GSTORE_MENU_HOME,
  GSTORE_MENU_LOGIN,
  GSTORE_MENU_LOGIN_REDIRECT,
  GSTORE_MENU_SHOP_LINKS,
} from "./storefrontMenu";

import "./storefront-menu-drawer.css";

type StorefrontMenuDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function StorefrontMenuDrawer({ open, onOpenChange }: StorefrontMenuDrawerProps) {
  const signedIn = useAuthStore(selectIsSignedIn);
  const [accountOpen, setAccountOpen] = useState(true);
  const submenuId = useId();

  useEffect(() => {
    if (!open) return;
    setAccountOpen(true);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        overlayClassName="sf-glass-drawer-overlay overlay-scrim bg-[rgb(23_35_53/0.28)] backdrop-blur-[16px] backdrop-saturate-150"
        className="gstore-menu-drawer gap-0 overflow-hidden p-0"
      >
        <SheetHeader className="gstore-menu-drawer__head space-y-0 text-left">
          <SheetTitle className="sr-only">Gstore menu</SheetTitle>
          <SheetDescription className="sr-only">
            Gstore account and shopping navigation
          </SheetDescription>
          <Link
            to={GSTORE_MENU_HOME}
            onClick={close}
            className="gstore-menu-drawer__back"
            aria-label="Back to GVRZE homepage"
          >
            <ArrowLeft className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
            BACK TO GVRZE
          </Link>
        </SheetHeader>

        <div className="gstore-menu-drawer__body">
          <button
            type="button"
            className="gstore-menu-drawer__account-toggle"
            aria-expanded={accountOpen}
            aria-controls={submenuId}
            onClick={() => setAccountOpen((current) => !current)}
          >
            My Account
            <span
              className={
                accountOpen
                  ? "gstore-menu-drawer__chevron"
                  : "gstore-menu-drawer__chevron is-collapsed"
              }
              aria-hidden="true"
            />
          </button>

          {accountOpen ? (
            <ul id={submenuId} className="gstore-menu-drawer__submenu">
              {GSTORE_MENU_ACCOUNT_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} onClick={close} className="gstore-menu-drawer__link">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}

          <nav className="gstore-menu-drawer__shop" aria-label="Shop">
            {GSTORE_MENU_SHOP_LINKS.map((item) => {
              if (item.to === "/gstore/category/$slug" && item.params) {
                return (
                  <Link
                    key={item.label}
                    to="/gstore/category/$slug"
                    params={item.params}
                    onClick={close}
                    className="gstore-menu-drawer__link"
                  >
                    {item.label}
                  </Link>
                );
              }
              return (
                <Link key={item.label} to="/gstore/browse" onClick={close} className="gstore-menu-drawer__link">
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="gstore-menu-drawer__footer">
          {signedIn ? (
            <Link
              to={GSTORE_MENU_ACCOUNT}
              onClick={close}
              className="gstore-menu-drawer__btn gstore-menu-drawer__btn--solid"
            >
              My Account
            </Link>
          ) : (
            <>
              <Link
                to={GSTORE_MENU_LOGIN}
                search={{ redirect: GSTORE_MENU_LOGIN_REDIRECT }}
                onClick={close}
                className="gstore-menu-drawer__btn gstore-menu-drawer__btn--outline"
              >
                Sign In
              </Link>
              <Link
                to={GSTORE_MENU_ACCOUNT}
                onClick={close}
                className="gstore-menu-drawer__btn gstore-menu-drawer__btn--solid"
              >
                Create Account
              </Link>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
