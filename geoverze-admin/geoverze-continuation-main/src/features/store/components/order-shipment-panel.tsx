import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Package,
  RefreshCw,
  Truck,
} from "lucide-react";
import { toast } from "sonner";

import { ActivityTimeline } from "@/components/shared/activity-timeline";
import { InspectorField } from "@/components/shared/inspector-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchGstoreOrderShippingDetail,
  runGstoreShipmentAction,
  upsertGstoreProductFulfillment,
} from "@/features/commerce/shippingApi";
import { fetchGstoreShiprocketLiveMode } from "@/features/commerce/gstoreShipmentServerBridge";
import { formatShipmentDetailItemLabel } from "@/features/store/orderLineDisplayLabel";
import { getShipmentActionDecision } from "@/features/store/shipmentActionPolicy";
import { resolveGstoreShippingLabelState } from "@/features/store/gstoreShipmentLabelDisplay";
import {
  formatAdminEstimatedDeliveryDisplay,
  formatAdminLastTrackingEvent,
  resolveGstoreTrackingUrl,
} from "@/features/store/gstoreShipmentTrackingDisplay";
import { formatAdminShipmentPhaseLabel } from "@/features/store/shipmentStatus";
import type { FulfillmentRow, GstoreShipmentAction } from "@/features/store/shipment-types";
import {
  InternalPendingShipmentCallout,
  ShiprocketLiveModeBanner,
} from "@/features/store/components/shiprocket-live-mode-banner";
import { adminKeys } from "@/lib/admin/keys";
import { useAdminQuery } from "@/lib/admin/hooks";
import { formatDate } from "@/features/users/format";

const ACTION_LABELS: Record<GstoreShipmentAction, string> = {
  create_shipment: "Create shipment",
  check_serviceability: "Check serviceability",
  assign_awb: "Assign AWB",
  schedule_pickup: "Schedule pickup",
  refresh_tracking: "Refresh tracking",
  retry_shipment: "Retry failed shipment",
};

type FulfillmentDraft = FulfillmentRow;

export function OrderShipmentPanel({
  orderId,
  paymentStatus,
  onChanged,
}: {
  orderId: string;
  paymentStatus: string;
  onChanged?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [detail, setDetail] = useState<Awaited<
    ReturnType<typeof fetchGstoreOrderShippingDetail>
  > | null>(null);
  const [fulfillmentDrafts, setFulfillmentDrafts] = useState<FulfillmentDraft[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const liveQuery = useAdminQuery(adminKeys.gstoreShiprocketLive, fetchGstoreShiprocketLiveMode);
  const shiprocketLive = Boolean(liveQuery.data);

  const load = async () => {
    setLoading(true);
    try {
      const next = await fetchGstoreOrderShippingDetail(orderId);
      setDetail(next);
      setFulfillmentDrafts(next.fulfillment ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [orderId]);

  const order = detail?.order ?? {};
  const shipment = detail?.shipment && typeof detail.shipment === "object" ? detail.shipment : null;
  const shipmentStatus = String(shipment?.["shipment_status"] ?? "none");

  const shippingAddress = useMemo(() => {
    const parts = [
      order["shipping_name"],
      order["shipping_line1"],
      order["shipping_line2"],
      [order["shipping_city"], order["shipping_state"], order["shipping_pincode"]]
        .filter(Boolean)
        .join(" "),
      order["shipping_country"],
    ].filter(Boolean);
    return parts.join(", ");
  }, [order]);

  const runAction = async (action: GstoreShipmentAction) => {
    setActionBusy(action);
    setMessage(null);
    try {
      const result = await runGstoreShipmentAction(orderId, action);
      const parts = [
        result.code?.replace(/_/g, " "),
        result.message,
        result.ok ? "Success" : "Request failed",
      ].filter(Boolean);
      setMessage(parts.join(" — "));
      await load();
      onChanged?.();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionBusy(null);
    }
  };

  const saveFulfillment = async (row: FulfillmentDraft) => {
    await upsertGstoreProductFulfillment({
      product_slug: row.product_slug,
      weight_g: row.weight_g,
      length_cm: row.length_cm,
      breadth_cm: row.breadth_cm,
      height_cm: row.height_cm,
      hsn_code: row.hsn_code,
      requires_shipping: row.requires_shipping,
      admin_notes: row.admin_notes ?? "",
    });
    await load();
    onChanged?.();
  };

  const logisticsIncomplete = fulfillmentDrafts.some(
    (f) => f.requires_shipping && !f.logistics_ready,
  );
  const providerOrderId = shipment?.["provider_order_id"];
  const providerShipmentId = shipment?.["provider_shipment_id"];
  const awbValue = shipment?.["awb"] != null ? String(shipment["awb"]) : null;

  const shipmentDecisionContext = useMemo(
    () => ({
      paymentStatus,
      shipmentStatus,
      logisticsIncomplete,
      shiprocketLiveEnabled: shiprocketLive,
      awb: awbValue,
      providerOrderId: providerOrderId != null ? String(providerOrderId) : null,
      providerShipmentId: providerShipmentId != null ? String(providerShipmentId) : null,
    }),
    [
      paymentStatus,
      shipmentStatus,
      logisticsIncomplete,
      shiprocketLive,
      awbValue,
      providerOrderId,
      providerShipmentId,
    ],
  );

  const labelDisplay = useMemo(
    () => resolveGstoreShippingLabelState(shipment, { shiprocketLive }),
    [shipment, shiprocketLive],
  );

  const trackingUrl = useMemo(() => resolveGstoreTrackingUrl(shipment), [shipment]);

  const lastTrackingDisplay = useMemo(
    () =>
      formatAdminLastTrackingEvent({
        shipmentStatus,
        awb: awbValue,
        lastTrackingEvent: shipment?.["last_tracking_event"],
      }),
    [shipmentStatus, awbValue, shipment],
  );

  const disabledActionReasons = useMemo(() => {
    const reasons: Array<{ action: GstoreShipmentAction; label: string; reason: string }> = [];
    for (const action of Object.keys(ACTION_LABELS) as GstoreShipmentAction[]) {
      const decision = getShipmentActionDecision({ action, ...shipmentDecisionContext });
      if (!decision.allowed && decision.reason) {
        reasons.push({ action, label: ACTION_LABELS[action], reason: decision.reason });
      }
    }
    return reasons;
  }, [shipmentDecisionContext]);

  if (loading && !detail) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Loading shipment data…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ShiprocketLiveModeBanner liveEnabled={shiprocketLive} />
      <InternalPendingShipmentCallout
        shipmentStatus={shipmentStatus}
        awb={awbValue}
        providerOrderId={providerOrderId != null ? String(providerOrderId) : null}
        providerShipmentId={providerShipmentId != null ? String(providerShipmentId) : null}
      />
      {logisticsIncomplete && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertTitle>Logistics incomplete</AlertTitle>
          <AlertDescription>
            Weight and dimensions are required before Shiprocket can accept this order. Enter
            accurate values below — do not guess.
          </AlertDescription>
        </Alert>
      )}

      {message && (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {message}
        </p>
      )}

      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Shipping label
        </p>
        {labelDisplay.url ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" asChild>
              <a href={labelDisplay.url} target="_blank" rel="noopener noreferrer">
                <Download className="size-4" aria-hidden="true" />
                Download shipping label
              </a>
            </Button>
            <span className="text-xs text-muted-foreground">
              Opens the carrier label in a new tab
              {labelDisplay.source === "gvrze_label_url" ? " (stored after generation)." : "."}
            </span>
          </div>
        ) : (
          <div className="mt-2 space-y-2">
            <p className="text-sm text-foreground">{labelDisplay.statusMessage}</p>
            {labelDisplay.canRetry ? (
              <Button
                size="sm"
                variant="outline"
                disabled={Boolean(actionBusy)}
                onClick={() => void runAction("generate_label")}
              >
                {actionBusy === "generate_label" ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="size-4" aria-hidden="true" />
                )}
                Regenerate label
              </Button>
            ) : null}
            <p className="text-xs text-muted-foreground">
              Regenerates only the label for the existing Shiprocket shipment — it does not create a
              new shipment or AWB.
            </p>
          </div>
        )}
      </div>

      <div>
        <InspectorField label="Order ID" value={<code className="text-xs">{orderId}</code>} />
        <InspectorField label="Order number" value={String(order["order_number"] ?? "—")} />
        <InspectorField label="Payment status" value={<StatusBadge status={paymentStatus} />} />
        <InspectorField label="Customer" value={String(order["customer_name"] ?? "—")} />
        <InspectorField label="Email" value={String(order["customer_email"] ?? "—")} />
        <InspectorField label="Shipping address" value={shippingAddress || "—"} />
        <InspectorField
          label="Shipment status"
          value={
            <div className="flex flex-col gap-1">
              <Badge variant="secondary">{shipmentStatus.replace(/_/g, " ")}</Badge>
              <span className="text-xs text-muted-foreground">
                {formatAdminShipmentPhaseLabel({
                  shipmentStatus,
                  awb: awbValue,
                  providerOrderId: providerOrderId != null ? String(providerOrderId) : null,
                  providerShipmentId:
                    providerShipmentId != null ? String(providerShipmentId) : null,
                })}
              </span>
            </div>
          }
        />
        <InspectorField label="Courier" value={String(shipment?.["courier_name"] ?? "—")} />
        <InspectorField label="AWB" value={awbValue?.trim() ? awbValue : "—"} />
        <InspectorField
          label="Shiprocket order ID"
          value={
            providerOrderId != null && String(providerOrderId).trim()
              ? String(providerOrderId)
              : "—"
          }
        />
        <InspectorField
          label="Shiprocket shipment ID"
          value={
            providerShipmentId != null && String(providerShipmentId).trim()
              ? String(providerShipmentId)
              : "—"
          }
        />
        <InspectorField
          label="Tracking URL"
          value={
            trackingUrl ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                <a
                  href={trackingUrl}
                  className="inline-flex items-center gap-1 text-xs text-primary underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open carrier tracking
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  onClick={() => {
                    void navigator.clipboard.writeText(trackingUrl).then(
                      () => toast.success("Tracking URL copied"),
                      () => toast.error("Could not copy tracking URL"),
                    );
                  }}
                >
                  <Copy className="size-3" aria-hidden="true" />
                  Copy URL
                </Button>
              </span>
            ) : awbValue?.trim() ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  No tracking link stored yet — use Refresh tracking after the first courier scan.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  onClick={() => {
                    void navigator.clipboard.writeText(awbValue).then(
                      () => toast.success("AWB copied"),
                      () => toast.error("Could not copy AWB"),
                    );
                  }}
                >
                  <Copy className="size-3" aria-hidden="true" />
                  Copy AWB
                </Button>
              </span>
            ) : (
              "—"
            )
          }
        />
        <InspectorField
          label="Estimated delivery"
          value={formatAdminEstimatedDeliveryDisplay(shipment?.["estimated_delivery_date"])}
        />
        <InspectorField label="Last tracking event" value={lastTrackingDisplay} />
        {shipment?.["last_error"] ? (
          <InspectorField
            label="Last error"
            value={
              <span className="text-xs text-destructive">{String(shipment["last_error"])}</span>
            }
          />
        ) : null}
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Line items
        </p>
        <ul className="divide-y divide-border rounded-lg border border-border text-sm">
          {(detail?.items ?? []).map((item) => (
            <li key={String(item["id"])} className="flex flex-wrap items-center gap-2 p-3">
              <Package className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 font-medium">
                {formatShipmentDetailItemLabel(item)}
              </span>
              <code className="text-xs text-muted-foreground">
                {String(item["sku"] || item["product_slug"])}
              </code>
              <span className="text-xs text-muted-foreground">×{String(item["quantity"])}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ACTION_LABELS) as GstoreShipmentAction[]).map((action) => {
            const decision = getShipmentActionDecision({
              action,
              ...shipmentDecisionContext,
            });
            return (
              <Button
                key={action}
                size="sm"
                variant={action === "retry_shipment" ? "outline" : "default"}
                disabled={Boolean(actionBusy) || !decision.allowed}
                title={!decision.allowed ? decision.reason : decision.reason || undefined}
                onClick={() => void runAction(action)}
              >
                {actionBusy === action ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Truck className="size-4" aria-hidden="true" />
                )}
                {ACTION_LABELS[action]}
              </Button>
            );
          })}
          <Button size="sm" variant="ghost" onClick={() => void load()} disabled={loading}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
        {disabledActionReasons.length > 0 ? (
          <ul className="space-y-1 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            {disabledActionReasons.map(({ action, label, reason }) => (
              <li key={action}>
                <span className="font-medium text-foreground">{label}:</span> {reason}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Server-side checks always apply even if an action is enabled.
        </p>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Product fulfillment
        </p>
        {fulfillmentDrafts.map((row, index) => (
          <div key={row.product_slug} className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <code className="text-xs font-medium">{row.product_slug}</code>
              <Badge variant={row.logistics_ready ? "secondary" : "destructive"}>
                {row.logistics_ready ? "Ready" : "Incomplete"}
              </Badge>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <NumberField
                label="Weight (g)"
                value={row.weight_g}
                onChange={(v) => patchDraft(setFulfillmentDrafts, index, { weight_g: v })}
              />
              <TextField
                label="HSN"
                value={row.hsn_code ?? ""}
                onChange={(v) => patchDraft(setFulfillmentDrafts, index, { hsn_code: v || null })}
              />
              <NumberField
                label="Length (cm)"
                value={row.length_cm}
                onChange={(v) => patchDraft(setFulfillmentDrafts, index, { length_cm: v })}
              />
              <NumberField
                label="Breadth (cm)"
                value={row.breadth_cm}
                onChange={(v) => patchDraft(setFulfillmentDrafts, index, { breadth_cm: v })}
              />
              <NumberField
                label="Height (cm)"
                value={row.height_cm}
                onChange={(v) => patchDraft(setFulfillmentDrafts, index, { height_cm: v })}
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void saveFulfillment(fulfillmentDrafts[index])}
            >
              Save logistics
            </Button>
          </div>
        ))}
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Shipment timeline
        </p>
        <ActivityTimeline
          events={(detail?.shipment_events ?? []).map((event) => ({
            id: event.id,
            actor: "shiprocket",
            action: event.event_description ?? event.status ?? "Update",
            target: event.status ?? "",
            time: event.event_timestamp
              ? formatDate(event.event_timestamp)
              : formatDate(event.created_at),
          }))}
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Email notifications
        </p>
        <ul className="divide-y divide-border rounded-lg border border-border text-sm">
          {(detail?.notifications ?? []).map((n) => (
            <li key={n.id} className="space-y-1 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{n.kind.replace(/_/g, " ")}</span>
                <StatusBadge status={n.status} />
                <span className="text-xs text-muted-foreground">{n.channel}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Attempts {n.attempt_count ?? 0}
                {n.provider_message_id ? ` · Resend ${n.provider_message_id}` : ""}
              </p>
              {n.error && <p className="text-xs text-destructive">{n.error}</p>}
            </li>
          ))}
          {(detail?.notifications ?? []).length === 0 && (
            <li className="p-3 text-xs text-muted-foreground">No notification ledger rows yet.</li>
          )}
        </ul>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (next: number | null) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        className="h-8 text-xs"
        inputMode="decimal"
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value.trim();
          onChange(raw === "" ? null : Number(raw));
        }}
      />
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input className="h-8 text-xs" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function patchDraft(
  setRows: React.Dispatch<React.SetStateAction<FulfillmentDraft[]>>,
  index: number,
  patch: Partial<FulfillmentDraft>,
) {
  setRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
}
