import { nationalPhoneDigits, PHONE_COUNTRIES, phoneCountryByIso } from "@/features/store/lib/phoneCountry";

type PhoneCountryInputProps = {
  id: string;
  iso: string;
  national: string;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  autoComplete?: string;
  onIsoChange: (iso: string) => void;
  onNationalChange: (national: string) => void;
};

export function PhoneCountryInput({
  id,
  iso,
  national,
  disabled,
  readOnly,
  error,
  autoComplete = "tel-national",
  onIsoChange,
  onNationalChange,
}: PhoneCountryInputProps) {
  const country = phoneCountryByIso(iso);
  const errorId = `${id}-error`;
  const locked = Boolean(disabled || readOnly);

  return (
    <div className="gstore-phone-field">
      <div className={`gstore-phone-row${locked ? " is-readonly" : " is-editable"}`}>
        <label className="sr-only" htmlFor={`${id}-iso`}>
          Country calling code
        </label>
        <select
          id={`${id}-iso`}
          className="gstore-phone-iso"
          value={country.iso}
          disabled={locked}
          aria-label="Country calling code"
          onChange={(event) => onIsoChange(event.target.value)}
        >
          {PHONE_COUNTRIES.map((row) => (
            <option key={row.iso} value={row.iso}>
              {row.flag} +{row.dial} {row.name}
            </option>
          ))}
        </select>
        <span className="gstore-phone-dial" aria-hidden="true">
          {country.flag} +{country.dial}
        </span>
        <input
          id={id}
          className="gstore-account-input gstore-profile-input gstore-phone-national"
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete={autoComplete}
          maxLength={10}
          placeholder="10-digit number"
          readOnly={readOnly}
          disabled={disabled}
          value={national}
          onChange={(event) => onNationalChange(nationalPhoneDigits(event.target.value))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      {error ? (
        <p id={errorId} className="gstore-account-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}