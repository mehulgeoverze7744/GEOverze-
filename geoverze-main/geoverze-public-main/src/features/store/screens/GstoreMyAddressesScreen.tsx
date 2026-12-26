import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { toast } from "sonner";

import { PhoneCountryInput } from "@/features/store/components/PhoneCountryInput";
import { gstoreAccountView } from "@/features/store/lib/gstoreAccountView";
import {
  deleteGstoreSavedAddress,
  fetchGstoreSavedAddresses,
  isMissingGstoreSavedAddressTableError,
  saveGstoreSavedAddress,
  setGstoreDefaultAddress,
  type GstoreSavedAddressRecord,
} from "@/features/store/lib/gstoreAddressApi";
import {
  EMPTY_GSTORE_ADDRESS,
  formatGstoreAddressSummary,
  GSTORE_ADDRESS_TYPES,
  gstoreAddressChanged,
  gstoreAddressIsValid,
  gstoreAddressTypeLabel,
  INDIAN_STATES,
  normalizeGstoreAddress,
  validateGstoreAddress,
  type GstoreAddressErrors,
  type GstoreAddressType,
  type GstoreAddressValues,
} from "@/features/store/lib/gstoreAddressForm";
import { phoneFromAuthUser, splitGstoreProfilePhone } from "@/features/store/lib/gstoreProfileForm";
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

function emptyAddress(name = "", phone = ""): GstoreAddressValues {
  const parsed = splitGstoreProfilePhone(phone);
  return normalizeGstoreAddress({
    ...EMPTY_GSTORE_ADDRESS,
    recipientName: name,
    phone,
    phoneIso: parsed.iso,
    phoneNational: parsed.national,
  });
}

/**
 * Gstore address book and Razorpay tokenised cards.
 * Never stores PAN/CVV. Razorpay can only save a card during paid checkout.
 */
export function GstoreMyAddressesScreen() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const view = gstoreAccountView(status);

  const [addresses, setAddresses] = useState<GstoreSavedAddressRecord[]>([]);
  const [values, setValues] = useState<GstoreAddressValues>(EMPTY_GSTORE_ADDRESS);
  const [original, setOriginal] = useState<GstoreAddressValues>(EMPTY_GSTORE_ADDRESS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [makeDefault, setMakeDefault] = useState(true);
  const [addressErrors, setAddressErrors] = useState<GstoreAddressErrors>({});
  const [savingAddress, setSavingAddress] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const addressLock = useRef(false);

  const [cards, setCards] = useState<GstoreSavedCard[]>([]);
  const [cardsError, setCardsError] = useState<string | null>(null);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [addPaymentOpen, setAddPaymentOpen] = useState(false);
  const [removingToken, setRemovingToken] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [formNote, setFormNote] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const hydrateToken = useRef(0);
  const hydratedFor = useRef<string | null>(null);
  const fallbackName = useRef("");
  const fallbackPhone = useRef("");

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
        fallbackPhone.current = phoneFromAuthUser(sessionUser);
        fallbackName.current = user.displayName ?? "";
        try {
          const saved = await fetchGstoreSavedAddresses(user.id);
          if (token !== hydrateToken.current) return;
          setAddresses(saved);
          setFormOpen(saved.length === 0);
          setValues(emptyAddress(fallbackName.current, fallbackPhone.current));
          setOriginal(emptyAddress(fallbackName.current, fallbackPhone.current));
          setEditingId(null);
          setMakeDefault(true);
        } catch (error) {
          if (isMissingGstoreSavedAddressTableError(error)) {
            setFormError("Address storage is not available yet. The saved-address table still needs to be applied.");
          } else {
            setFormError(error instanceof Error ? error.message : "Could not load your addresses.");
          }
        }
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

  const openNewForm = () => {
    setEditingId(null);
    setValues(emptyAddress(fallbackName.current, fallbackPhone.current));
    setOriginal(emptyAddress(fallbackName.current, fallbackPhone.current));
    setAddressErrors({});
    setMakeDefault(addresses.length === 0);
    setFormOpen(true);
    setFormNote(null);
  };

  const openEditForm = (row: GstoreSavedAddressRecord) => {
    const parsed = splitGstoreProfilePhone(row.phone);
    const next = normalizeGstoreAddress({ ...row, phoneIso: parsed.iso, phoneNational: parsed.national });
    setEditingId(row.id);
    setValues(next);
    setOriginal(next);
    setMakeDefault(row.isDefault);
    setAddressErrors({});
    setFormOpen(true);
    setFormNote(null);
  };

  const onSaveAddress = async () => {
    if (addressLock.current || savingAddress || !user) return;
    const nextErrors = validateGstoreAddress(values);
    if (!gstoreAddressIsValid(nextErrors)) {
      setAddressErrors(nextErrors);
      return;
    }
    if (editingId && !gstoreAddressChanged(original, values) && makeDefault === addresses.find((row) => row.id === editingId)?.isDefault) {
      setFormOpen(false);
      setFormNote("No address changes to save.");
      return;
    }
    addressLock.current = true;
    setSavingAddress(true);
    setFormError(null);
    setFormNote(null);
    try {
      await saveGstoreSavedAddress(user.id, values, {
        existingId: editingId,
        makeDefault,
      });
      const saved = await fetchGstoreSavedAddresses(user.id);
      setAddresses(saved);
      setFormOpen(false);
      setEditingId(null);
      setAddressErrors({});
      const note = editingId ? "Address updated." : "Address saved.";
      setFormNote(note);
      toast.success(note);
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

  const onSetDefault = async (addressId: string) => {
    if (!user) return;
    try {
      await setGstoreDefaultAddress(user.id, addressId);
      setAddresses(await fetchGstoreSavedAddresses(user.id));
      toast.success("Default delivery address updated.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not update the default address.");
    }
  };

  const onDeleteAddress = async (addressId: string) => {
    if (!user || deletingId) return;
    setDeletingId(addressId);
    setFormError(null);
    try {
      await deleteGstoreSavedAddress(user.id, addressId);
      const saved = await fetchGstoreSavedAddresses(user.id);
      setAddresses(saved);
      if (editingId === addressId) {
        setFormOpen(false);
        setEditingId(null);
      }
      setConfirmDeleteId(null);
      toast.success("Address removed.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not delete that address.");
    } finally {
      setDeletingId(null);
    }
  };

  const onAddPaymentMethod = () => {
    setFormError(null);
    setAddPaymentOpen(true);
    setFormNote(null);
  };

  const onSetDefaultCard = async (tokenId: string) => {
    const { error } = await supabase.auth.updateUser({ data: { [DEFAULT_TOKEN_KEY]: tokenId } });
    if (error) {
      setFormError(error.message);
      return;
    }
    setCards((prev) => prev.map((card) => ({ ...card, isDefault: card.tokenId === tokenId })));
    toast.success("Default card updated.");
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
      toast.success("Saved card removed.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not remove that card.");
    } finally {
      setRemovingToken(null);
    }
  };

  const loadingShell = view === "loading" || view === "guest" || (view === "account" && hydrating);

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

            <section className="gstore-account-block" aria-labelledby="gstore-address-label">
              <div className="gstore-profile-field-head">
                <h2 id="gstore-address-label" className="gstore-account-label">
                  Delivery addresses
                </h2>
                <button type="button" className="gstore-profile-edit" onClick={openNewForm}>
                  Add address
                </button>
              </div>

              {addresses.length === 0 && !formOpen ? (
                <p className="gstore-account-note">No saved addresses yet.</p>
              ) : null}

              <ul className="gstore-address-list">
                {addresses.map((row) => (
                  <li key={row.id} className={`gstore-address-card${row.isDefault ? " is-default" : ""}`}>
                    <div className="gstore-address-card-copy">
                      <p className="gstore-address-card-name">
                        {row.recipientName}
                        <span className="gstore-address-type">{gstoreAddressTypeLabel(row.addressType)}</span>
                        {row.isDefault ? <span className="gstore-saved-card-default">Default</span> : null}
                      </p>
                      <p>{formatGstoreAddressSummary(row)}</p>
                      <p>{row.phone}</p>
                    </div>
                    <div className="gstore-address-card-actions">
                      <button type="button" className="gstore-profile-edit" onClick={() => openEditForm(row)}>
                        Edit
                      </button>
                      {row.isDefault ? null : (
                        <button type="button" className="gstore-profile-edit" onClick={() => void onSetDefault(row.id)}>
                          Set default
                        </button>
                      )}
                      <button
                        type="button"
                        className="gstore-profile-edit"
                        onClick={() => setConfirmDeleteId(row.id)}
                        disabled={deletingId === row.id}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {formOpen ? (
                <form
                  className="gstore-address-editor"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void onSaveAddress();
                  }}
                  noValidate
                >
                  <h3 className="gstore-account-label">{editingId ? "Edit address" : "Add address"}</h3>
                  <AddressEditor
                    values={values}
                    errors={addressErrors}
                    onChange={(next) => {
                      setValues(next);
                      setAddressErrors({});
                    }}
                  />
                  <label className="gstore-address-default">
                    <input
                      type="checkbox"
                      checked={makeDefault}
                      onChange={(event) => setMakeDefault(event.target.checked)}
                    />
                    Set as default delivery address
                  </label>
                  <div className="gstore-profile-actions">
                    <button
                      type="button"
                      className="gstore-account-ghost"
                      onClick={() => {
                        setFormOpen(false);
                        setEditingId(null);
                        setAddressErrors({});
                      }}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="gstore-account-submit" disabled={savingAddress}>
                      {savingAddress ? "SAVING" : editingId ? "SAVE ADDRESS" : "ADD ADDRESS"}
                    </button>
                  </div>
                </form>
              ) : null}
            </section>

            <section className="gstore-account-block" aria-labelledby="gstore-card-label">
              <div className="gstore-profile-field-head">
                <h2 id="gstore-card-label" className="gstore-account-label">
                  Payment methods
                </h2>
                <button type="button" className="gstore-profile-edit" onClick={onAddPaymentMethod}>
                  Add payment method
                </button>
              </div>

              {cardsLoading ? (
                <div className="gstore-saved-card" aria-busy="true">
                  <span className="gstore-saved-card-copy">Loading saved cards…</span>
                </div>
              ) : cards.length > 0 ? (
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
              ) : (
                <div className="gstore-saved-card gstore-saved-card-empty">
                  <span className="gstore-saved-card-copy">No saved payment methods</span>
                </div>
              )}

              {cardsError ? <p className="gstore-account-error">{cardsError}</p> : null}

              {addPaymentOpen ? (
                <div className="gstore-payment-add">
                  <p className="gstore-account-note">{GSTORE_SAVED_PAYMENT_CAPABILITIES.addLimitation}</p>
                  <p className="gstore-account-note">
                    Cards are tokenised by Razorpay during a real checkout. GVRZE never stores card numbers or CVV.
                  </p>
                  <Link to="/gstore/checkout" className="gstore-account-submit">
                    Continue to checkout
                  </Link>
                  <button type="button" className="gstore-account-ghost" onClick={() => setAddPaymentOpen(false)}>
                    Close
                  </button>
                </div>
              ) : null}
            </section>
          </div>
        )}
      </main>

      {confirmDeleteId ? (
        <div className="gstore-reauth-backdrop" role="presentation" onClick={() => setConfirmDeleteId(null)}>
          <div
            className="gstore-reauth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gstore-delete-address-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="gstore-delete-address-title" className="gstore-reauth-title">
              Delete this address?
            </h2>
            <p className="gstore-reauth-copy">This removes the address from your account. It does not change past orders.</p>
            <button
              type="button"
              className="gstore-account-submit"
              onClick={() => void onDeleteAddress(confirmDeleteId)}
              disabled={Boolean(deletingId)}
            >
              {deletingId ? "DELETING" : "DELETE ADDRESS"}
            </button>
            <button type="button" className="gstore-account-ghost" onClick={() => setConfirmDeleteId(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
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
  const parsed = splitGstoreProfilePhone(values.phone);
  const iso = values.phoneIso ?? parsed.iso;
  const national = values.phoneNational ?? parsed.national;
  const set = (key: keyof GstoreAddressValues, value: string) => onChange({ ...values, [key]: value });

  return (
    <div className="gstore-address-editor-fields">
      <AddressInput
        id="recipientName"
        label="Full Name"
        value={values.recipientName}
        error={errors.recipientName}
        autoComplete="name"
        placeholder="Name on the delivery label"
        onChange={(value) => set("recipientName", value)}
      />
      <div className="gstore-profile-field">
        <label className="gstore-account-label" htmlFor="gstore-address-phone">
          Phone Number
        </label>
        <PhoneCountryInput
          id="gstore-address-phone"
          iso={iso}
          national={national}
          error={errors.phone}
          onIsoChange={(nextIso) => onChange({ ...values, phoneIso: nextIso, phoneNational: national, phone: national })}
          onNationalChange={(nextNational) =>
            onChange({ ...values, phoneIso: iso, phoneNational: nextNational, phone: nextNational })
          }
        />
      </div>
      <AddressInput id="country" label="Country" value="India" readOnly />
      <AddressInput
        id="pincode"
        label="PIN Code"
        value={values.pincode}
        error={errors.pincode}
        autoComplete="postal-code"
        inputMode="numeric"
        placeholder="400001"
        onChange={(value) => set("pincode", value.replace(/\D/g, "").slice(0, 6))}
      />
      <div className="gstore-profile-field">
        <label className="gstore-account-label" htmlFor="gstore-address-state">
          State
        </label>
        <select
          id="gstore-address-state"
          className="gstore-account-input gstore-profile-input is-editable"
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
        id="city"
        label="City"
        value={values.city}
        error={errors.city}
        autoComplete="address-level2"
        placeholder="Mumbai"
        onChange={(value) => set("city", value)}
      />
      <AddressInput
        id="line1"
        label="House/Flat Number"
        value={values.line1}
        error={errors.line1}
        autoComplete="address-line1"
        placeholder="Flat 12, Building name"
        onChange={(value) => set("line1", value)}
      />
      <AddressInput
        id="line2"
        label="Street/Area"
        value={values.line2}
        error={errors.line2}
        autoComplete="address-line2"
        placeholder="Street, area or locality"
        onChange={(value) => set("line2", value)}
      />
      <AddressInput
        id="landmark"
        label="Landmark (optional)"
        value={values.landmark}
        error={errors.landmark}
        placeholder="Near metro, opposite park"
        onChange={(value) => set("landmark", value)}
      />
      <fieldset className="gstore-profile-field">
        <legend className="gstore-account-label">Address Type</legend>
        <div className="gstore-address-types">
          {GSTORE_ADDRESS_TYPES.map((type) => (
            <label key={type} className={`gstore-address-type-chip${values.addressType === type ? " is-active" : ""}`}>
              <input
                type="radio"
                name="addressType"
                value={type}
                checked={values.addressType === type}
                onChange={() => set("addressType", type)}
              />
              {gstoreAddressTypeLabel(type as GstoreAddressType)}
            </label>
          ))}
        </div>
        {errors.addressType ? <p className="gstore-account-error">{errors.addressType}</p> : null}
      </fieldset>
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
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  autoComplete?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  readOnly?: boolean;
  placeholder?: string;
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
        className={`gstore-account-input gstore-profile-input ${readOnly ? "is-readonly" : "is-editable"}`}
        value={value}
        readOnly={readOnly}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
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