import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, RefreshCw, Truck, Undo2, XCircle } from "lucide-react";

import { ActionToolbar } from "@/components/shared/action-toolbar";
import { ActivityTimeline } from "@/components/shared/activity-timeline";
import { ChartCard } from "@/components/shared/chart-card";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { InspectorField } from "@/components/shared/inspector-panel";
import { PageBody } from "@/components/shared/page-body";
import { PageHeader } from "@/components/shared/page-header";
import { SearchBar } from "@/components/shared/search-bar";
import { SideDrawer } from "@/components/shared/side-drawer";
import { StatCard } from "@/components/shared/stat-card";
import { StatGrid } from "@/components/shared/stat-grid";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildOrderColumns } from "@/features/store/columns";
import { orderStatusSeries } from "@/features/store/data";
import { fetchMappedGstoreOrders, fetchMappedStoreProducts } from "@/features/store/live";
import { updateGstoreOrder } from "@/features/commerce/api";
import { fetchGstoreShiprocketLiveMode } from "@/features/commerce/gstoreShipmentServerBridge";
import { formatOrderLineLabel } from "@/features/store/orderLineDisplayLabel";
import { ShiprocketLiveModeBanner } from "@/features/store/components/shiprocket-live-mode-banner";
import { isInternalPendingShipment } from "@/features/store/shipmentStatus";
import { adminKeys } from "@/lib/admin/keys";
import { useAdminQuery } from "@/lib/admin/hooks";
import { useAdminRealtime } from "@/lib/admin/realtime";
import { OrderShipmentPanel } from "@/features/store/components/order-shipment-panel";
import { filterOrders } from "@/features/store/filtering";
import { OrderFilters } from "@/features/store/store-filters";
import { emptyOrderFilters, type OrderFilterState, type StoreOrder } from "@/features/store/types";
import { useStoreActions } from "@/features/store/use-store-actions";
import { formatDate } from "@/features/users/format";
import { downloadCsv } from "@/lib/admin/csv";
import { money, num } from "@/lib/format";

type OrdersSearch = { order?: string; tab?: string };

export const Route = createFileRoute("/store/orders")({
  validateSearch: (search: Record<string, unknown>): OrdersSearch => ({
    order: typeof search.order === "string" ? search.order : undefined,
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
  head: () => ({
    meta: [
      { title: "GVRZE Store Orders — GVRZE Admin" },
      {
        name: "description",
        content: "Track GVRZE Store orders, fulfilment timelines, refunds and cancellations.",
      },
      { property: "og:title", content: "GVRZE Store Orders — GVRZE Admin" },
      {
        property: "og:description",
        content: "Order management with full fulfilment timelines.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StoreOrdersPage,
});

function StoreOrdersPage() {
  const search = Route.useSearch();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<OrderFilterState>(emptyOrderFilters);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState<StoreOrder | null>(null);
  const [drawerTab, setDrawerTab] = useState("summary");
  const [markShippedOpen, setMarkShippedOpen] = useState(false);

  const productsQuery = useAdminQuery(adminKeys.storeProducts, fetchMappedStoreProducts);
  const ordersQuery = useAdminQuery(adminKeys.gstoreOrders, fetchMappedGstoreOrders);
  const liveQuery = useAdminQuery(adminKeys.gstoreShiprocketLive, fetchGstoreShiprocketLiveMode);
  useAdminRealtime("gstore_orders", [adminKeys.gstoreOrders, adminKeys.dashboard]);
  const actions = useStoreActions(productsQuery.data ?? [], ordersQuery.data ?? [], [], []);

  const rows = useMemo(
    () => filterOrders(actions.orders, query, filters),
    [actions.orders, query, filters],
  );
  const columns = useMemo(() => buildOrderColumns(query), [query]);
  const statusChart = useMemo(() => orderStatusSeries(actions.orders), [actions.orders]);

  const revenue = actions.orders
    .filter((order) => order.status === "paid" || order.status === "shipped")
    .reduce((sum, order) => sum + order.total, 0);
  const pending = actions.orders.filter((order) => order.status === "pending").length;
  const shipped = actions.orders.filter((order) => order.status === "shipped").length;
  const refunded = actions.orders.filter((order) => order.status === "refunded").length;

  const current = active ? (actions.orders.find((o) => o.id === active.id) ?? active) : null;

  useEffect(() => {
    if (!search.order?.trim() || actions.orders.length === 0) return;
    const needle = search.order.trim().toLowerCase();
    const match = actions.orders.find(
      (o) => o.id.toLowerCase() === needle || o.orderNumber.toLowerCase() === needle,
    );
    if (match) {
      setActive(match);
      setDrawerTab(search.tab === "shipment" ? "shipment" : "summary");
    }
  }, [search.order, search.tab, actions.orders]);

  const markShippedBlocked =
    current &&
    isInternalPendingShipment({
      shipmentStatus: current.shipmentStatus,
      awb: current.awb,
    });

  const refresh = () => {
    setLoading(true);
    void ordersQuery.refetch().finally(() => setLoading(false));
  };

  return (
    <>
      <PageHeader
        title="Order Management"
        description="Every GVRZE Store order with payment, fulfilment and refund history."
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              downloadCsv(
                "gstore-orders.csv",
                ["id", "order_number", "customer", "email", "status", "payment", "total", "placed_at"],
                rows.map((order) => [
                  order.id,
                  order.orderNumber,
                  order.customer,
                  order.email,
                  order.status,
                  order.paymentStatus,
                  order.total,
                  order.placedAt,
                ]),
              )
            }
          >
            <Download className="size-4" aria-hidden="true" />
            Export
          </Button>
        }
      />

      <PageBody>
        <ShiprocketLiveModeBanner liveEnabled={Boolean(liveQuery.data)} />
        <StatGrid columns={4} label="Order statistics" className="mt-4">
          <StatCard label="Orders" value={num(actions.orders.length)} />
          <StatCard label="Revenue" value={money(revenue)} hint={`${num(shipped)} shipped`} />
          <StatCard label="Pending" value={num(pending)} hint="Awaiting payment" />
          <StatCard label="Refunded" value={num(refunded)} />
        </StatGrid>

        <ChartCard
          title="Orders by status"
          series={statusChart.series}
          labels={statusChart.labels}
          state={loading ? "loading" : "ready"}
        />

        <ActionToolbar
          selectedCount={selectedIds.length}
          onClearSelection={() => setSelectedIds([])}
          bulkActions={[
            {
              label: "Mark as shipped",
              icon: <Truck className="size-4" aria-hidden="true" />,
              onSelect: () => actions.setOrderStatus(selectedIds, "shipped"),
            },
            {
              label: "Refund selected",
              variant: "destructive",
              icon: <Undo2 className="size-4" aria-hidden="true" />,
              onSelect: () => actions.requestRefund(selectedIds),
            },
            {
              label: "Cancel selected",
              variant: "destructive",
              icon: <XCircle className="size-4" aria-hidden="true" />,
              onSelect: () => actions.requestCancel(selectedIds),
            },
          ]}
          actions={[
            {
              label: "Refresh",
              icon: <RefreshCw className="size-4" aria-hidden="true" />,
              onSelect: refresh,
            },
          ]}
        >
          <SearchBar
            compact
            value={query}
            onChange={setQuery}
            label="Search orders"
            placeholder="Search order number, UUID, AWB, customer, email…"
          />
        </ActionToolbar>

        <OrderFilters value={filters} onChange={setFilters} />

        <p className="text-xs text-muted-foreground" aria-live="polite">
          {num(rows.length)} of {num(actions.orders.length)} orders
        </p>

        <DataTable
          data={rows}
          columns={columns}
          getRowId={(item) => item.id}
          highlight={query}
          hideToolbar
          hideBulkBar
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          loading={loading}
          pageSize={25}
          onRowClick={(item) => {
            setActive(item);
            setDrawerTab("summary");
          }}
          emptyTitle="No orders match your search"
          emptyDescription="Try another search term or clear the filters."
          emptyAction={
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => {
                setQuery("");
                setFilters(emptyOrderFilters);
              }}
            >
              Clear search and filters
            </Button>
          }
          renderMobileCard={(item) => (
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">{item.id}</p>
              <p className="text-xs text-muted-foreground">
                {item.customer} · {money(item.total)} · {item.status}
              </p>
            </div>
          )}
        />
      </PageBody>

      <SideDrawer
        open={Boolean(current)}
        onOpenChange={(open) => !open && setActive(null)}
        title={current ? `Order ${current.orderNumber}` : "Order"}
        description={
          current ? `${current.customer} · ${current.id}` : undefined
        }
      >
        {current && (
          <Tabs value={drawerTab} onValueChange={setDrawerTab}>
            <TabsList>
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="shipment">Shipment</TabsTrigger>
              <TabsTrigger value="items">Items</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
            </TabsList>

            <TabsContent value="summary" className="mt-4">
              <div>
                <InspectorField label="Status" value={<StatusBadge status={current.status} />} />
                <InspectorField label="Customer" value={current.customer} />
                <InspectorField label="Email" value={current.email} />
                <InspectorField label="Channel" value={current.channel} />
                <InspectorField label="Shipping address" value={current.shippingAddress} />
                <InspectorField label="Subtotal" value={money(current.subtotal)} />
                <InspectorField label="Shipping" value={money(current.shipping)} />
                <InspectorField label="Discount" value={money(current.discount)} />
                <InspectorField label="Coupon" value={current.couponCode ?? "—"} />
                <InspectorField label="Total" value={money(current.total)} />
                <InspectorField label="Placed" value={formatDate(current.placedAt)} />
              </div>
              <p className="mb-3 text-xs text-muted-foreground">
                Mark shipped updates the Gstore order status for admin and customer-facing views only. It does not
                dispatch via Shiprocket or confirm carrier pickup.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  title={
                    markShippedBlocked
                      ? "Resolve or complete the internal pending shipment before marking the order shipped."
                      : undefined
                  }
                  onClick={() => setMarkShippedOpen(true)}
                  disabled={current.status === "shipped" || Boolean(markShippedBlocked)}
                >
                  <Truck className="size-4" aria-hidden="true" />
                  Mark shipped
                </Button>
                <ConfirmDialog
                  open={markShippedOpen}
                  onOpenChange={setMarkShippedOpen}
                  title="Mark order as shipped?"
                  description="This is an administrative order-status change only. It does not create an AWB, notify Shiprocket, or prove the parcel was dispatched. Use this after manual fulfilment or when carrier tracking already exists."
                  confirmLabel="Update order status"
                  onConfirm={() => {
                    void updateGstoreOrder(current.id, "shipped").then(() => void ordersQuery.refetch());
                    setMarkShippedOpen(false);
                  }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void updateGstoreOrder(current.id, "refunded").then(() => void ordersQuery.refetch());
                  }}
                >
                  <Undo2 className="size-4" aria-hidden="true" />
                  Refund
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    void updateGstoreOrder(current.id, "cancelled").then(() => void ordersQuery.refetch());
                  }}
                >
                  <XCircle className="size-4" aria-hidden="true" />
                  Cancel
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="shipment" className="mt-4">
              <OrderShipmentPanel
                orderId={current.id}
                paymentStatus={current.paymentStatus}
                onChanged={() => void ordersQuery.refetch()}
              />
            </TabsContent>

            <TabsContent value="items" className="mt-4">
              <ul className="divide-y divide-border rounded-lg border border-border">
                {current.lines.length === 0 ? (
                  <li className="p-3 text-sm text-muted-foreground">No line items loaded.</li>
                ) : (
                  current.lines.map((line) => (
                    <li key={line.id} className="flex flex-col gap-1 p-3 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <span className="min-w-0 flex-1 font-medium text-foreground">
                          {formatOrderLineLabel(line)}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">x{line.quantity}</span>
                      </div>
                      {line.options && Object.keys(line.options).length > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {Object.entries(line.options)
                            .map(([key, value]) => `${key}: ${value}`)
                            .join(" · ")}
                        </p>
                      ) : null}
                      <span className="text-xs text-muted-foreground tabular">
                        {money(line.unitPrice * line.quantity)}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </TabsContent>

            <TabsContent value="timeline" className="mt-4">
              <ActivityTimeline
                events={current.timeline.map((event) => ({
                  id: event.id,
                  actor: event.actor,
                  action: event.action,
                  target: event.target,
                  time: formatDate(event.time),
                }))}
              />
            </TabsContent>
          </Tabs>
        )}
      </SideDrawer>

      {actions.confirm && (
        <ConfirmDialog
          open
          onOpenChange={(next) => !next && actions.setConfirm(null)}
          title={actions.confirm.title}
          description={actions.confirm.description}
          confirmLabel={actions.confirm.confirmLabel}
          destructive={actions.confirm.destructive}
          onConfirm={() => {
            actions.confirm?.onConfirm();
            actions.setConfirm(null);
            setSelectedIds([]);
          }}
        />
      )}
    </>
  );
}
