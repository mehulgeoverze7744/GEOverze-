import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";

import { gstoreAccountView } from "@/features/store/lib/gstoreAccountView";
import {
  fetchGstoreSavedAddress,
  fetchLatestGstoreOrderAddress,
  isMissingGstoreSavedAddressTableError,
  saveGstoreSavedAddress,
} from "@/features/store/lib/gstoreAddressApi";
import {
  EMPTY_GSTORE_ADDRESS,
  formatGstoreAddressSummary,
  gstoreAddressChanged,
  gstoreAddressIsValid,
  INDIAN_STATES,
  normalizeGstoreAddress,
  validateGstoreAddress,
  type GstoreAddressErrors,
  type GstoreAddressValues,
} from "@/features/store/lib/gstoreAddressForm";
import { phoneFromAuthUser } from "@/features/store/lib/gstoreProfileForm";
import {
  GSTORE_SAVED_PAYMENT_CAPABILITIES,
  gstoreCardNetworkLabel,
  maskGstoreCardLast4,
  type GstoreSavedCard,
} from "@/features/store/lib/gstoreSavedPayment";
import {
  deleteGstoreSavedCardFn,
  listGstoreSavedCardsFn,
} from "@/features/store/lib/gstoreSavedPayment.server";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import { StorefrontNav } from "../storefront/StorefrontNav";

const DEFAULT_TOKEN_KEY = "gstore_default_payment_token";

/**
 * Gstore My Address and Payments. Address is public.gstore_saved_addresses.
 * Cards are Razorpay tokens only — never PAN/CVV, never a local card table.
 */
export function GstoreMyAddressesScreen() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const view = gstoreAccountView(status);

  const [values, setValues] = useState<GstoreAddressValues>(EMPTY_GSTORE_ADDRESS);
  const [original, setOriginal] = useState<GstoreAddressValues>(EMPTY_GSTORE_ADDRESS);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressErrors, setAddressErrors] = useState<GstoreAddressErrors>({});
  const [savingAddress, setSavingAddress] = useState(false);
  const addressLock = useRef(false);

  const [cards, setCards] = useState<GstoreSavedCard[]>([]);
  const [cardsError, setCardsError] = useState<string | null>(null);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [editingCard, setEditingCard] = useState(false);
  const [removingToken, setRemovingToken] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [formNote, setFormNote] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const hydrateToken = useRef(0);
  const hydratedFor = useRef<string | null>(null);

  useEffect(() => {
    if (view === "guest") {
      void navigate({ to: "/gstore/account", replace: true });
    }
  }, [navigate, view]);

  useEffect(() => {
    if (view !== "account" || !user) {
      hydratedFor.current = null;
      return;
    }
    if (hydratedFor.current === user.id) return;
    const token = ++hydrateToken.current;
    hydratedFor.current = user.id;
    setHydrating(true);
    setFormError(null);

    void (async () => {
      try {
        const { data: auth } = await supabase.auth.getUser();
        if (token !== hydrateToken.current) return;
        const sessionUser = auth.user && auth.user.id === user.id ? auth.user : null;
        const fallbackPhone = phoneFromAuthUser(sessionUser);
        const fallbackName = user.displayName ?? "";

        let next = {
          ...EMPTY_GSTORE_ADDRESS,
          recipientName: fallbackName,
          phone: fallbackPhone,
        };
        let savedId: string | null = null;
        try {
          const saved = await fetchGstoreSavedAddress(user.id);
          if (saved) {
            next = saved;
            savedId = saved.id;
          } else {
            const fromOrder = await fetchLatestGstoreOrderAddress(user.id);
            if (fromOrder) {
              next = {
                ...fromOrder,
                recipientName: fromOrder.recipientName || fallbackName,
                phone: fromOrder.phone || fallbackPhone,
              };
            }
          }
        } catch (error) {
          if (isMissingGstoreSavedAddressTableError(error)) {
            setFormError("Address storage is not available yet. The saved-address table still needs to be applied.");
          } else {
            setFormError(error instanceof Error ? error.message : "Could not load your address.");
          }
        }

        if (token !== hydrateToken.current) return;
        const normalized = normalizeGstoreAddress(next);
        setValues(normalized);
        setOriginal(normalized);
        setAddressId(savedId);
        setEditingAddress(false);
      } finally {
        if (token === hydrateToken.current) setHydrating(false);
      }
    })();
  }, [view, user]);

  useEffect(() => {
    if (view !== "account" || !user) return;
    let cancelled = false;
    setCardsLoading(true);
    void (async () => {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) {
        if (!cancelled) {
          setCards([]);
          setCardsError(null);
          setCardsLoading(false);
        }
        return;
      }
      try {
        const result = await listGstoreSavedCardsFn({ data: { access_token: accessToken } });
        if (cancelled) return;
        const preferred =
          typeof data.session?.user.user_metadata?.[DEFAULT_TOKEN_KEY] === "string"
            ? String(data.session.user.user_metadata[DEFAULT_TOKEN_KEY])
            : "";
        const methods = result.methods.map((card, index) => ({
          ...card,
          isDefault: preferred ? card.tokenId === preferred : result.methods.length === 1 || index === 0,
        }));
        setCards(methods);
        setCardsError(result.error);
      } catch (error) {
        if (!cancelled) {
          setCards([]);
          setCardsError(error instanceof Error ? error.message : "Could not load saved cards.");
        }
      } finally {
        if (!cancelled) setCardsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [view, user]);

  const onSaveAddress = async () => {
    if (addressLock.current || savingAddress || !user) return;
    const nextErrors = validateGstoreAddress(values);
    if (!gstoreAddressIsValid(nextErrors)) {
      setAddressErrors(nextErrors);
      return;
    }
    if (!gstoreAddressChanged(original, values) && addressId) {
      setEditingAddress(false);
      setFormNote("No address changes to save.");
      return;
    }
    addressLock.current = true;
    setSavingAddress(true);
    setFormError(null);
    setFormNote(null);
    try {
      const saved = await saveGstoreSavedAddress(user.id, values, addressId);
      const normalized = normalizeGstoreAddress(saved);
      setAddressId(saved.id);
      setValues(normalized);
      setOriginal(normalized);
      setEditingAddress(false);
      setAddressErrors({});
      setFormNote("Address saved.");
    } catch (error) {
      if (isMissingGstoreSavedAddressTableError(error)) {
        setFormError("Address storage is not available yet. Apply the gstore_saved_addresses migration.");
      } else {
        setFormError(error instanceof Error ? error.message : "Could not save your address.");
      }
    } finally {
      addressLock.current = false;
      setSavingAddress(false);
    }
  };

  const onAddPaymentMethod = () => {
    setFormError(null);
    setFormNote(GSTORE_SAVED_PAYMENT_CAPABILITIES.addLimitation);
    setEditingCard(true);
  };

  const onSetDefaultCard = async (tokenId: string) => {
    const { error } = await supabase.auth.updateUser({ data: { [DEFAULT_TOKEN_KEY]: tokenId } });
    if (error) {
      setFormError(error.message);
      return;
    }
    setCards((prev) => prev.map((card) => ({ ...card, isDefault: card.tokenId === tokenId })));
    setFormNote("Default card updated.");
  };

  const onRemoveCard = async (card: GstoreSavedCard) => {
    if (removingToken) return;
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;
    if (!accessToken) {
      setFormError("Sign in again to remove this card.");
      return;
    }
    setRemovingToken(card.tokenId);
    setFormError(null);
    try {
      await deleteGstoreSavedCardFn({
        data: {
          access_token: accessToken,
          customerId: card.customerId,
          tokenId: card.tokenId,
        },
      });
      setCards((prev) => prev.filter((item) => item.tokenId !== card.tokenId));
      setFormNote("Saved card removed.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not remove that card.");
    } finally {
      setRemovingToken(null);
    }
  };

  const loadingShell = view === "loading" || view === "guest" || (view === "account" && hydrating);
  const summary = values.line1.trim() ? formatGstoreAddressSummary(values) : "";
  const defaultCard = cards.find((card) => card.isDefault) ?? cards[0] ?? null;

  return (
    <div id="gvrze-storefront" className="gvrze-gstore-account">
      <StorefrontNav variant="solid" chrome="account" />
      <main className="gstore-account-main" aria-busy={loadingShell} aria-live="polite">
        {loadingShell ? null : (
          <div className="gstore-profile-form gstore-addresses-form">
            <h1 className="gstore-account-title">My Address and Payments</h1>

            {formError ? (
              <p className="gstore-account-banner" role="alert">
                {formError}
              </p>
            ) : null}
            {formNote ? <p className="gstore-account-note">{formNote}</p> : null}

            <section className="gstore-profile-field" aria-labelledby="gstore-address-label">
              <div className="gstore-profile-field-head">
                <h2 id="gstore-address-label" className="gstore-account-label">
                  Address
                </h2>
                {editingAddress ? (
                  <button
                    type="button"
                    className="gstore-profile-edit"
                    onClick={() => void onSaveAddress()}
                    disabled={savingAddress}
                  >
                    {savingAddress ? "Saving" : "Save"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="gstore-profile-edit"
                    onClick={() => {
                      setEditingAddress(true);
                      setFormNote(null);
                    }}
                    aria-label="Edit Address"
                  >
                    Edit
                  </button>
                )}
              </div>
              {editingAddress ? (
                <AddressEditor
                  values={values}
                  errors={addressErrors}
                  onChange={(next) => {
                    setValues(next);
                    setAddressErrors({});
                  }}
                />
              ) : (
                <input
                  className="gstore-account-input gstore-profile-input"
                  readOnly
                  value={summary}
                  aria-labelledby="gstore-address-label"
                  placeholder="No saved address"
                />
              )}
            </section>

            <section className="gstore-profile-field" aria-labelledby="gstore-card-label">
              <div className="gstore-profile-field-head">
                <h2 id="gstore-card-label" className="gstore-account-label">
                  Saved Card
                </h2>
                <button
                  type="button"
                  className="gstore-profile-edit"
                  onClick={() => {
                    setEditingCard((open) => !open);
                    setFormNote(null);
                  }}
                  aria-label="Edit Saved Card"
                >
                  {editingCard ? "Done" : "Edit"}
                </button>
              </div>

              {cardsLoading ? (
                <div className="gstore-saved-card" aria-busy="true">
                  <span className="gstore-saved-card-copy">Loading saved cards…</span>
                </div>
              ) : defaultCard ? (
                <SavedCardRow card={defaultCard} />
              ) : (
                <div className="gstore-saved-card gstore-saved-card-empty">
                  <span className="gstore-saved-card-copy">No saved card</span>
                </div>
              )}

              {cardsError ? <p className="gstore-account-error">{cardsError}</p> : null}

              {editingCard ? (
                <div className="gstore-saved-card-manage">
                  {cards.length === 0 ? (
                    <p className="gstore-account-note">{GSTORE_SAVED_PAYMENT_CAPABILITIES.addLimitation}</p>
                  ) : (
                    <ul className="gstore-saved-card-list">
                      {cards.map((card) => (
                        <li key={card.tokenId}>
                          <SavedCardRow card={card} />
                          <div className="gstore-saved-card-actions">
                            {card.isDefault ? null : (
                              <button type="button" className="gstore-profile-edit" onClick={() => void onSetDefaultCard(card.tokenId)}>
                                Set default
                              </button>
                            )}
                            <button
                              type="button"
                              className="gstore-profile-edit"
                              onClick={() => void onRemoveCard(card)}
                              disabled={removingToken === card.tokenId}
                            >
                              {removingToken === card.tokenId ? "Removing" : "Remove"}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </section>

            <button type="button" className="gstore-account-submit" onClick={onAddPaymentMethod}>
              ADD PAYMENT METHOD
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

function AddressEditor({
  values,
  errors,
  onChange,
}: {
  values: GstoreAddressValues;
  errors: GstoreAddressErrors;
  onChange: (values: GstoreAddressValues) => void;
}) {
  const set = (key: keyof GstoreAddressValues, value: string) => onChange({ ...values, [key]: value });
  return (
    <div className="gstore-address-editor">
      <AddressInput
        id="recipientName"
        label="Recipient name"
        value={values.recipientName}
        error={errors.recipientName}
        autoComplete="name"
        onChange={(value) => set("recipientName", value)}
      />
      <AddressInput
        id="phone"
        label="Phone"
        value={values.phone}
        error={errors.phone}
        autoComplete="tel"
        inputMode="tel"
        onChange={(value) => set("phone", value)}
      />
      <AddressInput
        id="line1"
        label="Address line 1"
        value={values.line1}
        error={errors.line1}
        autoComplete="address-line1"
        onChange={(value) => set("line1", value)}
      />
      <AddressInput
        id="line2"
        label="Address line 2 (optional)"
        value={values.line2}
        error={errors.line2}
        autoComplete="address-line2"
        onChange={(value) => set("line2", value)}
      />
      <AddressInput
        id="city"
        label="City"
        value={values.city}
        error={errors.city}
        autoComplete="address-level2"
        onChange={(value) => set("city", value)}
      />
      <div className="gstore-profile-field">
        <label className="gstore-account-label" htmlFor="gstore-address-state">
          State
        </label>
        <select
          id="gstore-address-state"
          className="gstore-account-input gstore-profile-input"
          value={values.state}
          onChange={(event) => set("state", event.target.value)}
          aria-invalid={errors.state ? true : undefined}
        >
          {INDIAN_STATES.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
        {errors.state ? <p className="gstore-account-error">{errors.state}</p> : null}
      </div>
      <AddressInput
        id="pincode"
        label="PIN code"
        value={values.pincode}
        error={errors.pincode}
        autoComplete="postal-code"
        inputMode="numeric"
        onChange={(value) => set("pincode", value)}
      />
      <AddressInput id="country" label="Country" value="India" readOnly />
    </div>
  );
}

function AddressInput({
  id,
  label,
  value,
  error,
  autoComplete,
  inputMode,
  readOnly,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  autoComplete?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  readOnly?: boolean;
  onChange?: (value: string) => void;
}) {
  const inputId = `gstore-address-${id}`;
  return (
    <div className="gstore-profile-field">
      <label className="gstore-account-label" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className="gstore-account-input gstore-profile-input"
        value={value}
        readOnly={readOnly}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        aria-invalid={error ? true : undefined}
      />
      {error ? <p className="gstore-account-error">{error}</p> : null}
    </div>
  );
}

function SavedCardRow({ card }: { card: GstoreSavedCard }) {
  const masked = maskGstoreCardLast4(card.last4);
  return (
    <div className="gstore-saved-card">
      <CardNetworkMark network={card.network} />
      <span className="gstore-saved-card-copy">
        <span className="gstore-saved-card-digits">{masked}</span>
        {card.isDefault ? <span className="gstore-saved-card-default">Default</span> : null}
      </span>
      <span className="gstore-saved-card-chevron" aria-hidden="true">
        ›
      </span>
    </div>
  );
}

function CardNetworkMark({ network }: { network: GstoreSavedCard["network"] }) {
  const label = gstoreCardNetworkLabel(network);
  if (network === "mastercard") {
    return (
      <span className="gstore-card-mark" role="img" aria-label={label}>
        <svg width="32" height="20" viewBox="0 0 32 20" aria-hidden="true">
          <circle cx="12" cy="10" r="8" fill="#eb001b" />
          <circle cx="20" cy="10" r="8" fill="#f79e1b" />
          <path d="M16 4.4a8 8 0 0 1 0 11.2 8 8 0 0 1 0-11.2z" fill="#ff5f00" />
        </svg>
      </span>
    );
  }
  return (
    <span className="gstore-card-mark gstore-card-mark-text" aria-label={label}>
      {label.slice(0, 4)}
    </span>
  );
}
