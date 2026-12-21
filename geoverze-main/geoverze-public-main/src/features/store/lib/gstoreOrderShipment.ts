/**
 * Customer-facing shipping / tracking presentation for Gstore orders.
 * Does not invent tracking URLs — only uses persisted tracking_url values.
 */

import {
  AWAITING_COURIER_ESTIMATE,
  formatEstimatedDeliveryDateLabel,
} from "../../../lib/shipping/shiprocketEtdParse.ts";

export type GstoreShipmentSnapshot = {
  awb: string | null;
  courier_name: string | null;
  tracking_url: string | null;
  shipment_status: string | null;
  estimated_delivery_date?: string | null;
};

export type GstoreShippingCustomerView = {
  headline: string;
  detail: string | null;
  trackingUrl: string | null;
  awbLabel: string | null;
  courierName: string | null;
  estimatedDeliveryLabel: string | null;
  showEstimatedDelivery: boolean;
  showTrackButton: boolean;
};

function estimatedDeliveryFields(shipment: GstoreShipmentSnapshot | null): {
  estimatedDeliveryLabel: string | null;
  showEstimatedDelivery: boolean;
} {
  const label = formatEstimatedDeliveryDateLabel(shipment?.estimated_delivery_date);
  if (label) return { estimatedDeliveryLabel: label, showEstimatedDelivery: true };
  if (shipment?.awb?.trim()) {
    return { estimatedDeliveryLabel: AWAITING_COURIER_ESTIMATE, showEstimatedDelivery: true };
  }
  return { estimatedDeliveryLabel: null, showEstimatedDelivery: false };
}

function normalizedHttpUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

function isPaid(paymentStatus: string): boolean {
  return paymentStatus === "paid";
}

function isInternalPendingCustomerShipment(
  shipment: GstoreShipmentSnapshot | null | undefined,
): boolean {
  if (!shipment) return false;
  if (shipment.shipment_status !== "pending") return false;
  return !shipment.awb?.trim();
}

const CUSTOMER_STATUS_COPY: Record<string, { headline: string; detail: string }> = {
  pending: {
    headline: "Preparing your order",
    detail: "We've confirmed payment and are preparing your package for shipment.",
  },
  created: {
    headline: "Shipment booked",
    detail: "Your order is registered with our courier partner.",
  },
  awb_assigned: {
    headline: "AWB assigned",
    detail: "Your carrier AWB is assigned. Tracking will appear when the carrier publishes a link.",
  },
  pickup_scheduled: {
    headline: "Pickup scheduled",
    detail: "Courier pickup has been scheduled for your package.",
  },
  picked_up: {
    headline: "Picked up",
    detail: "Your package has been picked up by the courier.",
  },
  in_transit: {
    headline: "In transit",
    detail: "Your package is on the way.",
  },
  out_for_delivery: {
    headline: "Out for delivery",
    detail: "Your package is out for delivery today.",
  },
  delivered: {
    headline: "Delivered",
    detail: "Your order has been delivered.",
  },
  exception: {
    headline: "Delivery exception",
    detail: "There's an update on your shipment. We'll email you with details.",
  },
  cancelled: {
    headline: "Shipment cancelled",
    detail: "This shipment was cancelled. Contact support if you need help.",
  },
  failed: {
    headline: "Shipment issue",
    detail: "There was a problem preparing your shipment. Our team has been notified and will follow up.",
  },
};

export function buildGstoreShippingCustomerView(input: {
  payment_status: string;
  order_status: string;
  tracking_number: string | null;
  shipment: GstoreShipmentSnapshot | null;
}): GstoreShippingCustomerView {
  const trackingUrl = normalizedHttpUrl(input.shipment?.tracking_url);
  const legacyAwb = input.tracking_number?.trim() || null;
  const shipmentAwb = input.shipment?.awb?.trim() || null;
  const awbLabel = shipmentAwb || legacyAwb;
  const courierName = input.shipment?.courier_name?.trim() || null;
  const shipmentStatus = input.shipment?.shipment_status?.trim() || null;
  const etd = estimatedDeliveryFields(input.shipment);

  if (trackingUrl) {
    return {
      headline: "Your order is on the way",
      detail: courierName ? `Shipped via ${courierName}` : null,
      trackingUrl,
      awbLabel,
      courierName,
      ...etd,
      showTrackButton: true,
    };
  }

  if (!isPaid(input.payment_status)) {
    return {
      headline: "Shipping updates after payment",
      detail: "Complete payment to start fulfillment.",
      trackingUrl: null,
      awbLabel: null,
      courierName: null,
      estimatedDeliveryLabel: null,
      showEstimatedDelivery: false,
      showTrackButton: false,
    };
  }

  if (!input.shipment) {
    return {
      headline: "Preparing your order",
      detail: "Shipment pending — we'll email you when your package ships.",
      trackingUrl: null,
      awbLabel: null,
      courierName: null,
      estimatedDeliveryLabel: null,
      showEstimatedDelivery: false,
      showTrackButton: false,
    };
  }

  if (isInternalPendingCustomerShipment(input.shipment)) {
    return {
      headline: "Shipment booking pending",
      detail:
        "Your payment is confirmed. Courier booking is not complete yet — tracking and AWB will appear after dispatch.",
      trackingUrl: null,
      awbLabel: null,
      courierName,
      ...etd,
      showTrackButton: false,
    };
  }

  if (!awbLabel && !trackingUrl) {
    return {
      headline: "Shipment preparation in progress",
      detail: "Your order is being prepared for dispatch. Tracking will appear once the carrier AWB is assigned.",
      trackingUrl: null,
      awbLabel: null,
      courierName,
      ...etd,
      showTrackButton: false,
    };
  }

  if (shipmentStatus && CUSTOMER_STATUS_COPY[shipmentStatus]) {
    const copy = CUSTOMER_STATUS_COPY[shipmentStatus];
    return {
      headline: copy.headline,
      detail: courierName ? `${copy.detail} Courier: ${courierName}.` : copy.detail,
      trackingUrl: null,
      awbLabel,
      courierName,
      ...etd,
      showTrackButton: false,
    };
  }

  if (awbLabel && !trackingUrl) {
    return {
      headline: "Shipment in progress",
      detail: courierName
        ? `Shipped via ${courierName}. Tracking link will appear when available from the carrier.`
        : "Tracking link will appear when available from the carrier.",
      trackingUrl: null,
      awbLabel,
      courierName,
      ...etd,
      showTrackButton: false,
    };
  }

  return {
    headline: "Preparing your order",
    detail: "Shipment pending — tracking will appear here when available.",
    trackingUrl: null,
    awbLabel: null,
    courierName,
    ...etd,
    showTrackButton: false,
  };
}