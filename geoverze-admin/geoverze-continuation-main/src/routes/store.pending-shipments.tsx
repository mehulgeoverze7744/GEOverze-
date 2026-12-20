import { Link, createFileRoute } from "@tanstack/react-router";
import { Loader2, Package } from "lucide-react";
import { useMemo, useState } from "react";

import { PageBody } from "@/components/shared/page-body";
import { PageHeader } from "@/components/shared/page-header";
import { SearchBar } from "@/components/shared/search-bar";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { fetchGstoreShippingSummaries } from "@/features/commerce/shippingApi";
import { fetchAllGstoreOrderItems } from "@/features/commerce/api";
import { groupGstoreOrderLinesByOrderId } from "@/features/store/mapGstoreOrderLines";
import { formatOrderLinesSummary } from "@/features/store/orderLineDisplayLabel";
import {
  filterPendingShipmentSummaries,
  pendingShipmentOperationalHint,
} from "@/features/store/pendingShipments";
import { ShiprocketLiveModeBanner } from "@/features/store/components/shiprocket-live-mode-banner";
import { fetchGstoreShiprocketLiveMode } from "@/features/commerce/gstoreShipmentServerBridge";
import { orderSearchHaystack } from "@/features/store/filtering";
import type { ShippingSummaryRow } from "@/features/store/shipment-types";
import { adminKeys } from "@/lib/admin/keys";
import { useAdminQuery } from "@/lib/admin/hooks";
import { formatDate } from "@/features/users/format";

export const Route = createFileRoute("/store/pending-shipments")({
  head: () => ({
    meta: [{ title: "Pending Shipments — GVRZE Admin" }],
  }),
  component: PendingShipmentsPage,
});

function PendingShipmentsPage() {
  const [query, setQuery] = useState("");
  const summariesQuery = useAdminQuery(adminKeys.gstoreShippingSummaries, fetchGstoreShippingSummaries);
  const itemsQuery = useAdminQuery(adminKeys.gstoreOrderItems, fetchAllGstoreOrderItems);
  const liveQuery = useAdminQuery(adminKeys.gstoreShiprocketLive, fetchGstoreShiprocketLiveMode);

  const lineSummaryByOrderId = useMemo(() => {
    const grouped = groupGstoreOrderLinesByOrderId(itemsQuery.data ?? []);
    const map = new Map<string, string>();
    for (const [orderId, lines] of grouped) {
      map.set(orderId, formatOrderLinesSummary(lines));
    }
    return map;
  }, [itemsQuery.data]);

  const pendingRows = useMemo(() => {
    const pending = filterPendingShipmentSummaries(summariesQuery.data ?? []);
    if (!query.trim()) return pending;
    const needle = query.trim().toLowerCase();
    return pending.filter((row) => {
      const haystack = [
        row.order_id,
        row.order_number,
        row.shipment_status,
        row.awb ?? "",
        lineSummaryByOrderId.get(row.order_id) ?? "",
      ];
      return haystack.some((v) => v.toLowerCase().includes(needle));
    });
  }, [summariesQuery.data, query, lineSummaryByOrderId]);

  const loading = summariesQuery.isLoading || itemsQuery.isLoading;

  return (
    <>
      <PageHeader
        title="Pending shipments"
        description="Paid Gstore orders with an internal pending shipment record. Carrier booking is disabled while Shiprocket live mode is off."
      />
      <PageBody>
        <ShiprocketLiveModeBanner liveEnabled={Boolean(liveQuery.data)} />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <SearchBar
            compact
            value={query}
            onChange={setQuery}
            label="Search pending shipments"
            placeholder="Order number, UUID, AWB, product slug…"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void summariesQuery.refetch();
              void itemsQuery.refetch();
              void liveQuery.refetch();
            }}
          >
            Refresh
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
          {pendingRows.length} pending shipment{pendingRows.length === 1 ? "" : "s"}
        </p>
        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Loading…
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
            {pendingRows.map((row) => (
              <PendingShipmentRow
                key={row.order_id}
                row={row}
                productSummary={lineSummaryByOrderId.get(row.order_id) ?? "—"}
              />
            ))}
            {pendingRows.length === 0 && (
              <li className="p-4 text-sm text-muted-foreground">No pending shipments match your filters.</li>
            )}
          </ul>
        )}
      </PageBody>
    </>
  );
}

function PendingShipmentRow({
  row,
  productSummary,
}: {
  row: ShippingSummaryRow;
  productSummary: string;
}) {
  const hint = pendingShipmentOperationalHint(row);
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 p-4">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold">{row.order_number}</span>
          <StatusBadge status={row.payment_status} />
          <span className="text-xs text-muted-foreground">{hint}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Placed {formatDate(row.created_at)} · Order ID{" "}
          <code className="font-mono">{row.order_id.slice(0, 8)}…</code>
        </p>
        <p className="flex items-center gap-1 text-sm">
          <Package className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{productSummary}</span>
        </p>
      </div>
      <Button size="sm" variant="secondary" asChild>
        <Link
          to="/store/orders"
          search={{ order: row.order_id, tab: "shipment" }}
        >
          Open shipment
        </Link>
      </Button>
    </li>
  );
}
