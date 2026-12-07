import type { CustomerGatewayId } from "@/lib/payments/types";
import type { GatewayAvailability } from "@/lib/payments/gatewaySelection";
import { gatewayDisplayName, listSelectableGateways } from "@/lib/payments/gatewaySelection";

type PaymentGatewaySelectorProps = {
  gateways: GatewayAvailability[];
  value: CustomerGatewayId | null;
  onChange: (id: CustomerGatewayId) => void;
  disabled?: boolean;
};

export function PaymentGatewaySelector({
  gateways,
  value,
  onChange,
  disabled,
}: PaymentGatewaySelectorProps) {
  const selectable = listSelectableGateways(gateways);
  if (selectable.length === 0) return null;

  return (
    <fieldset className="checkout-gateway" disabled={disabled}>
      <legend className="checkout-gateway__legend">Payment method</legend>
      <div className="checkout-gateway__list" role="radiogroup" aria-label="Payment method">
        {selectable.map((gateway) => {
          const selected = value === gateway.id;
          return (
            <label
              key={gateway.id}
              className={`checkout-gateway__option${selected ? " checkout-gateway__option--selected" : ""}`}
            >
              <input
                type="radio"
                name="gvrze-payment-gateway"
                value={gateway.id}
                checked={selected}
                onChange={() => onChange(gateway.id)}
              />
              <span>
                <strong>{gatewayDisplayName(gateway.id)}</strong>
                <em>
                  {gateway.role === "primary" ? "Selected by default" : "Alternative option"}
                </em>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
