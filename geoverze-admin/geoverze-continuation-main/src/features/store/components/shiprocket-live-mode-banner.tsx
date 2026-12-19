import { AlertTriangle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const SHIPROCKET_LIVE_OFF_BANNER_COPY =
  "Shiprocket live mode is OFF — shipments are stored internally and no AWB or pickup is created." as const;

export function ShiprocketLiveModeBanner({ liveEnabled }: { liveEnabled: boolean }) {
  if (liveEnabled) return null;
  return (
    <Alert>
      <AlertTriangle className="size-4" aria-hidden="true" />
      <AlertTitle>Shiprocket live mode is OFF</AlertTitle>
      <AlertDescription>{SHIPROCKET_LIVE_OFF_BANNER_COPY}</AlertDescription>
    </Alert>
  );
}

export function InternalPendingShipmentCallout({
  shipmentStatus,
  awb,
  providerOrderId,
  providerShipmentId,
}: {
  shipmentStatus: string;
  awb: string | null | undefined;
  providerOrderId?: string | null;
  providerShipmentId?: string | null;
}) {
  const internal =
    shipmentStatus === "pending" &&
    !awb?.trim() &&
    !providerOrderId?.trim() &&
    !providerShipmentId?.trim();
  if (!internal) return null;
  return (
    <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-950 dark:text-amber-100">
      Internal pending queue — the carrier has not received this order. No AWB or pickup exists yet.
    </p>
  );
}