import { useMemo, useState } from "react";
import { AlertTriangle, Download, Pencil, RefreshCw, Truck } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/shared/data-table";
import { PageBody } from "@/components/shared/page-body";
import { PageHeader } from "@/components/shared/page-header";
import { SearchBar } from "@/components/shared/search-bar";
import { StatCard } from "@/components/shared/stat-card";
import { StatGrid } from "@/components/shared/stat-grid";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { downloadCsv } from "@/lib/admin/csv";
import { adminKeys } from "@/lib/admin/keys";
import { useAdminQuery } from "@/lib/admin/hooks";
import { formatDate } from "@/features/users/format";

import {
  fetchGstoreShippingLogisticsCatalog,
  upsertGstoreProductFulfillment,
} from "./shippingApi";
import {
  ORBIT_CANONICAL_FULFILLMENT_SLUG,
  isOrbitAliasSlug,
  orbitPartnerSlug,
} from "./shippingLogisticsCatalog";
import {
  assertAdminRpcShape,
  detectOrbitLogisticsMismatch,
  filterShippingLogisticsRows,
  mergeCatalogWithFulfillment,
  shippingLogisticsCsvHeaders,
  shippingLogisticsToCsvRows,
  summarizeShippingLogistics,
  validateFulfillmentMeasurements,
  type LogisticsCollectionFilter,
  type LogisticsReadinessFilter,
  type ShippingLogisticsRow,
} from "./shippingLogisticsLogic";

type EditDraft = {
  weight_g: string;
  length_cm: string;
  breadth_cm: string;
  height_cm: string;
  hsn_code: string;
  admin_notes: string;
  syncOrbitPartner: boolean;
};

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : NaN;
}

function rowToDraft(row: ShippingLogisticsRow): EditDraft {
  return {
    weight_g: row.weight_g === null ? "" : String(row.weight_g),
    length_cm: row.length_cm === null ? "" : String(row.length_cm),
    breadth_cm: row.breadth_cm === null ? "" : String(row.breadth_cm),
    height_cm: row.height_cm === null ? "" : String(row.height_cm),
    hsn_code: row.hsn_code ?? "",
    admin_notes: row.admin_notes ?? "",
    syncOrbitPartner: isOrbitAliasSlug(row.slug),
  };
}

async function loadMergedRows(): Promise<ShippingLogisticsRow[]> {
  const data = await fetchGstoreShippingLogisticsCatalog();
  return mergeCatalogWithFulfillment(assertAdminRpcShape(data));
}

export function ShippingLogisticsScreen() {
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState<LogisticsCollectionFilter>("all");
  const [readiness, setReadiness] = useState<LogisticsReadinessFilter>("all");
  const [editing, setEditing] = useState<ShippingLogisticsRow | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const catalogQuery = useAdminQuery(adminKeys.shippingLogistics, loadMergedRows);
  const rows = catalogQuery.data ?? [];

  const filtered = useMemo(
    () => filterShippingLogisticsRows(rows, { query, collection, readiness }),
    [rows, query, collection, readiness],
  );
  const summary = useMemo(() => summarizeShippingLogistics(rows), [rows]);

  const orbitMismatch = useMemo(() => {
    const canonical = rows.find((r) => r.slug === ORBIT_CANONICAL_FULFILLMENT_SLUG);
    const alias = rows.find((r) => r.slug === "new-age-tshirt");
    if (!canonical || !alias) return false;
    return detectOrbitLogisticsMismatch(canonical, alias);
  }, [rows]);

  const columns = useMemo(
    () => [
      {
        id: "name",
        header: "Product",
        accessor: (row: ShippingLogisticsRow) => row.name,
        cell: (row: ShippingLogisticsRow) => (
          <div className="min-w-[10rem] space-y-1">
            <p className="font-medium leading-tight">{row.name}</p>
            <code className="text-xs text-muted-foreground">{row.slug}</code>
            {row.bloom_verify_flag ? (
              <Badge variant="outline" className="mt-1 border-amber-500 text-amber-700">
                Verify weight
              </Badge>
            ) : null}
            {isOrbitAliasSlug(row.slug) ? (
              <Badge variant="outline" className="mt-1">
                ORBIT alias
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        id: "collection",
        header: "Collection",
        accessor: (row: ShippingLogisticsRow) => row.collection,
      },
      {
        id: "variants",
        header: "Variants",
        accessor: (row: ShippingLogisticsRow) => row.variantsLabel,
      },
      {
        id: "weight",
        header: "Weight (g)",
        accessor: (row: ShippingLogisticsRow) => row.weight_g ?? "—",
      },
      {
        id: "dims",
        header: "L × B × H (cm)",
        accessor: (row: ShippingLogisticsRow) =>
          row.length_cm === null
            ? "—"
            : `${row.length_cm} × ${row.breadth_cm ?? "?"} × ${row.height_cm ?? "?"}`,
      },
      {
        id: "hsn",
        header: "HSN",
        accessor: (row: ShippingLogisticsRow) => row.hsn_code ?? "—",
      },
      {
        id: "ready",
        header: "Ready",
        accessor: (row: ShippingLogisticsRow) => (row.computed_ready ? "Ready" : "Incomplete"),
        cell: (row: ShippingLogisticsRow) => (
          <Badge variant={row.computed_ready ? "secondary" : "destructive"}>
            {row.computed_ready ? "Ready" : "Incomplete"}
          </Badge>
        ),
      },
      {
        id: "updated",
        header: "Updated",
        accessor: (row: ShippingLogisticsRow) =>
          row.updated_at ? formatDate(row.updated_at) : "—",
      },
      {
        id: "actions",
        header: "",
        accessor: () => "",
        cell: (row: ShippingLogisticsRow) => (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing(row);
              setDraft(rowToDraft(row));
            }}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit
          </Button>
        ),
      },
    ],
    [],
  );

  const saveDraft = async () => {
    if (!editing || !draft) return;
    const measurements = {
      weight_g: parseOptionalNumber(draft.weight_g),
      length_cm: parseOptionalNumber(draft.length_cm),
      breadth_cm: parseOptionalNumber(draft.breadth_cm),
      height_cm: parseOptionalNumber(draft.height_cm),
    };

    if (Object.values(measurements).some((v) => Number.isNaN(v))) {
      toast.error("Measurements must be valid numbers or left empty.");
      return;
    }

    const cleaned = {
      weight_g: Number.isNaN(measurements.weight_g) ? null : measurements.weight_g,
      length_cm: Number.isNaN(measurements.length_cm) ? null : measurements.length_cm,
      breadth_cm: Number.isNaN(measurements.breadth_cm) ? null : measurements.breadth_cm,
      height_cm: Number.isNaN(measurements.height_cm) ? null : measurements.height_cm,
    };

    const errors = validateFulfillmentMeasurements(cleaned);
    if (errors.length > 0) {
      toast.error(errors.map((e) => e.message).join(" "));
      return;
    }

    const partnerSlug = orbitPartnerSlug(editing.slug);
    const partner = partnerSlug ? rows.find((r) => r.slug === partnerSlug) : null;
    if (partner && !draft.syncOrbitPartner) {
      const mismatch = detectOrbitLogisticsMismatch(cleaned, partner);
      if (mismatch) {
        toast.error(
          `ORBIT logistics mismatch with ${partnerSlug}. Enable sync or align measurements with canonical ${ORBIT_CANONICAL_FULFILLMENT_SLUG}.`,
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        weight_g: cleaned.weight_g,
        length_cm: cleaned.length_cm,
        breadth_cm: cleaned.breadth_cm,
        height_cm: cleaned.height_cm,
        hsn_code: draft.hsn_code.trim() || null,
        admin_notes: draft.admin_notes,
        requires_shipping: true,
      };
      await upsertGstoreProductFulfillment({
        product_slug: editing.slug,
        ...payload,
      });
      if (draft.syncOrbitPartner && partnerSlug) {
        await upsertGstoreProductFulfillment({
          product_slug: partnerSlug,
          ...payload,
        });
      }
      toast.success("Shipping logistics saved.");
      setEditing(null);
      setDraft(null);
      await catalogQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Shipping Logistics"
        description="Packed weight and dimensions for Shiprocket serviceability and fulfilment. Does not change prices or checkout."
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void catalogQuery.refetch()}
              disabled={catalogQuery.loading}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Refresh
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadCsv(
                  "gstore-shipping-logistics.csv",
                  shippingLogisticsCsvHeaders(),
                  shippingLogisticsToCsvRows(rows),
                )
              }
            >
              <Download className="size-4" aria-hidden="true" />
              Export CSV
            </Button>
          </>
        }
      />

      <PageBody>
        <StatGrid columns={4} label="Shipping logistics summary">
          <StatCard
            label="Purchasable SKUs"
            value={String(summary.totalSkus)}
            icon={Truck}
            hint="Physical products on the live storefront"
            state={catalogQuery.loading ? "loading" : "ready"}
          />
          <StatCard
            label="Ready to ship"
            value={String(summary.readyToShip)}
            icon={Truck}
            hint={`${summary.readinessPercent}% readiness`}
            state={catalogQuery.loading ? "loading" : "ready"}
          />
          <StatCard
            label="Incomplete"
            value={String(summary.incompleteRecords)}
            icon={AlertTriangle}
            hint={`${summary.missingWeight} missing weight`}
            state={catalogQuery.loading ? "loading" : "ready"}
          />
          <StatCard
            label="Missing dimensions"
            value={String(summary.missingDimensions)}
            icon={AlertTriangle}
            hint="Length, breadth or height empty"
            state={catalogQuery.loading ? "loading" : "ready"}
          />
        </StatGrid>

        {orbitMismatch ? (
          <Alert variant="destructive" className="mt-4">
            <AlertTitle>ORBIT alias logistics mismatch</AlertTitle>
            <AlertDescription>
              Canonical fulfilment slug is <code>{ORBIT_CANONICAL_FULFILLMENT_SLUG}</code>. Legacy
              orders may use <code>new-age-tshirt</code>. Align both records or enable sync when
              editing either SKU.
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchBar value={query} onChange={setQuery} placeholder="Search name or SKU…" />
          <div className="flex flex-wrap gap-2">
            <Select
              value={collection}
              onValueChange={(v) => setCollection(v as LogisticsCollectionFilter)}
            >
              <SelectTrigger className="w-[10rem]">
                <SelectValue placeholder="Collection" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All collections</SelectItem>
                <SelectItem value="PRIME">PRIME</SelectItem>
                <SelectItem value="BASICS">BASICS</SelectItem>
                <SelectItem value="Accessories">Accessories</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={readiness}
              onValueChange={(v) => setReadiness(v as LogisticsReadinessFilter)}
            >
              <SelectTrigger className="w-[10rem]">
                <SelectValue placeholder="Readiness" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All readiness</SelectItem>
                <SelectItem value="ready">Ready only</SelectItem>
                <SelectItem value="incomplete">Incomplete</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4">
          <DataTable
            columns={columns}
            data={filtered}
            getRowId={(row) => row.slug}
            loading={catalogQuery.loading}
            emptyTitle={
              catalogQuery.error
                ? "Could not load logistics catalogue"
                : "No products match your filters"
            }
            emptyDescription={
              catalogQuery.error
                ? "Ensure migration 20261219180000 is applied and you are signed in as admin."
                : "Try clearing search or readiness filters."
            }
          />
        </div>
      </PageBody>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit shipping logistics</DialogTitle>
          </DialogHeader>
          {editing && draft ? (
            <div className="space-y-4">
              <div>
                <p className="font-medium">{editing.name}</p>
                <code className="text-xs text-muted-foreground">{editing.slug}</code>
              </div>
              {editing.bloom_verify_flag ? (
                <Alert>
                  <AlertTitle>BLOOM weight needs verification</AlertTitle>
                  <AlertDescription>
                    Current packed weight is {editing.weight_g} g. Confirm with a physical
                    measurement before relying on Shiprocket freight quotes.
                  </AlertDescription>
                </Alert>
              ) : null}
              {isOrbitAliasSlug(editing.slug) ? (
                <Alert>
                  <AlertTitle>ORBIT alias pair</AlertTitle>
                  <AlertDescription>
                    Recommended canonical mapping: <code>{ORBIT_CANONICAL_FULFILLMENT_SLUG}</code>.
                    Partner slug: <code>{orbitPartnerSlug(editing.slug)}</code>.
                  </AlertDescription>
                </Alert>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Packed weight (g)" value={draft.weight_g} onChange={(v) => setDraft({ ...draft, weight_g: v })} />
                <Field label="HSN (optional)" value={draft.hsn_code} onChange={(v) => setDraft({ ...draft, hsn_code: v })} />
                <Field label="Length (cm)" value={draft.length_cm} onChange={(v) => setDraft({ ...draft, length_cm: v })} />
                <Field label="Breadth (cm)" value={draft.breadth_cm} onChange={(v) => setDraft({ ...draft, breadth_cm: v })} />
                <Field label="Height (cm)" value={draft.height_cm} onChange={(v) => setDraft({ ...draft, height_cm: v })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-notes">Admin notes</Label>
                <Textarea
                  id="admin-notes"
                  value={draft.admin_notes}
                  onChange={(e) => setDraft({ ...draft, admin_notes: e.target.value })}
                  rows={3}
                />
              </div>
              {isOrbitAliasSlug(editing.slug) ? (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draft.syncOrbitPartner}
                    onChange={(e) => setDraft({ ...draft, syncOrbitPartner: e.target.checked })}
                  />
                  Apply the same measurements to the paired ORBIT slug
                </label>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={() => void saveDraft()} disabled={saving}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" />
    </div>
  );
}