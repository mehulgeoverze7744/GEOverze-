import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { PageBody } from "@/components/shared/page-body";
import { PageHeader } from "@/components/shared/page-header";
import { SearchBar } from "@/components/shared/search-bar";
import { StatCard } from "@/components/shared/stat-card";
import { StatGrid } from "@/components/shared/stat-grid";
import { Input } from "@/components/ui/input";
import { SettingsCard, SettingsField, SettingsToggle } from "@/features/ops/settings-card";
import {
  couponStats,
  fetchCouponRedemptions,
  fetchCouponSettings,
  fetchPromoCoupons,
  setCouponUserOverride,
  updateCouponSettings,
  upsertPromoCoupon,
  type CouponRedemptionRow,
  type CouponSettingsRow,
  type PromoCouponRow,
} from "@/features/store/coupons-api";
import { fetchUsers } from "@/features/users/api";
import { adminKeys } from "@/lib/admin/keys";
import { useAdminQuery } from "@/lib/admin/hooks";
import { moneyMinor, num } from "@/lib/format";
import { formatAdminError } from "@/lib/supabase/query";

export const Route = createFileRoute("/store/coupons")({
  head: () => ({
    meta: [
      { title: "Coupon Management — GVRZE Admin" },
      {
        name: "description",
        content: "Configure username-based percentage coupons for Gstore and membership checkout.",
      },
    ],
  }),
  component: CouponManagementPage,
});

function datetimeLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

function redemptionColumns(): DataTableColumn<CouponRedemptionRow>[] {
  return [
    {
      id: "username",
      header: "Username",
      accessor: (row) => row.username_key,
      cell: (row) => <span className="font-medium">@{row.username_key}</span>,
    },
    {
      id: "code",
      header: "Coupon",
      accessor: (row) => row.coupon_code,
      cell: (row) => <code className="font-mono text-xs">{row.coupon_code}</code>,
    },
    {
      id: "percent",
      header: "%",
      accessor: (row) => row.discount_percent,
      align: "right",
      cell: (row) => `${row.discount_percent}%`,
    },
    {
      id: "discount",
      header: "Discount",
      accessor: (row) => row.discount_minor,
      align: "right",
      cell: (row) => moneyMinor(row.discount_minor),
    },
    {
      id: "checkout",
      header: "Checkout",
      accessor: (row) => row.checkout_type,
      cell: (row) => (row.checkout_type === "gstore" ? "Gstore" : "Membership"),
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => row.status,
    },
    {
      id: "payment",
      header: "Payment",
      accessor: (row) => row.payment_status,
    },
    {
      id: "date",
      header: "Date",
      accessor: (row) => row.captured_at ?? row.reserved_at,
      cell: (row) => new Date(row.captured_at ?? row.reserved_at).toLocaleString("en-IN"),
    },
  ];
}

function CouponManagementPage() {
  const settingsQuery = useAdminQuery(adminKeys.coupons, fetchCouponSettings);
  const promoQuery = useAdminQuery([...adminKeys.coupons, "promo"], fetchPromoCoupons);
  const redemptionsQuery = useAdminQuery(adminKeys.couponRedemptions, fetchCouponRedemptions);
  const usersQuery = useAdminQuery(adminKeys.users, fetchUsers);
  const settings = settingsQuery.data;
  const redemptions = useMemo(() => redemptionsQuery.data ?? [], [redemptionsQuery.data]);
  const stats = useMemo(() => couponStats(redemptions), [redemptions]);
  const [query, setQuery] = useState("");
  const [overrideUsername, setOverrideUsername] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return redemptions;
    return redemptions.filter(
      (row) =>
        row.coupon_code.toLowerCase().includes(needle) ||
        row.username_key.toLowerCase().includes(needle) ||
        row.checkout_type.toLowerCase().includes(needle),
    );
  }, [query, redemptions]);

  const persistToggle = (key: string, value: boolean) => {
    void updateCouponSettings({ [key]: value })
      .then(() => {
        toast.success("Coupon setting saved.");
        void settingsQuery.refetch();
      })
      .catch((error) => toast.error(formatAdminError(error)));
  };

  const saveOverride = async (disabled: boolean) => {
    const handle = overrideUsername.trim().replace(/^@/, "");
    const user = usersQuery.data?.find(
      (row) => row.username?.toLowerCase() === handle.toLowerCase(),
    );
    if (!user) {
      toast.error("No registered customer matches that username.");
      return;
    }
    try {
      await setCouponUserOverride(user.id, disabled);
      toast.success(
        disabled ? `Disabled coupons for @${handle}.` : `Enabled coupons for @${handle}.`,
      );
    } catch (error) {
      toast.error(formatAdminError(error));
    }
  };

  return (
    <>
      <PageHeader
        title="Coupon Management"
        description="Username + percentage codes with no prefix (example shape: USERNAME20). Percentages and rules are stored in the database — no code deploy is required to change them."
      />
      <PageBody>
        <StatGrid>
          <StatCard label="Coupons redeemed" value={num(stats.redeemed)} />
          <StatCard label="Discounts granted" value={moneyMinor(stats.discountsMinor)} />
          <StatCard
            label="System"
            value={settings?.enabled ? "Enabled" : "Disabled"}
            hint={settings ? `Max ${settings.max_discount_percent}%` : "Loading"}
          />
          <StatCard
            label="Open reservations"
            value={num(stats.reserved)}
            hint="Released if payment is not confirmed"
          />
        </StatGrid>

        {settings ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <GeneralSettingsCard
              settings={settings}
              onToggle={persistToggle}
              onSaved={() => void settingsQuery.refetch()}
            />
            <DiscountSettingsCard
              settings={settings}
              onSaved={() => void settingsQuery.refetch()}
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Loading coupon settings…</p>
        )}

        <PromoCouponsCard
          rows={promoQuery.data ?? []}
          loading={promoQuery.isLoading}
          onSaved={() => void promoQuery.refetch()}
        />

        <SettingsCard
          title="Disable a customer coupon"
          description="Personal coupons stay bound to the registered username. Disable a specific account without turning the whole system off."
          saveLabel="Disable username"
          onSave={() => saveOverride(true)}
        >
          <SettingsField label="Registered username" htmlFor="coupon-override-user">
            <Input
              id="coupon-override-user"
              value={overrideUsername}
              onChange={(event) => setOverrideUsername(event.target.value)}
              placeholder="MEHUL"
            />
          </SettingsField>
          <button
            type="button"
            className="text-xs text-muted-foreground underline"
            onClick={() => void saveOverride(false)}
          >
            Re-enable this username instead
          </button>
        </SettingsCard>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold tracking-tight">Redemption history</h2>
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search username, code or checkout type"
          />
          <DataTable
            columns={redemptionColumns()}
            data={filtered}
            getRowId={(row) => row.id}
            hideToolbar
            emptyTitle="No coupon redemptions yet"
            emptyDescription="Apply is a quote only. A row is captured after confirmed payment."
          />
        </div>
      </PageBody>
    </>
  );
}

function GeneralSettingsCard({
  settings,
  onToggle,
  onSaved,
}: {
  settings: CouponSettingsRow;
  onToggle: (key: string, value: boolean) => void;
  onSaved: () => void;
}) {
  return (
    <SettingsCard
      title="General settings"
      description="Master switches for Gstore and membership coupons. Codes are USERNAME + percentage, with no prefix."
      onSave={async (form) => {
        const data = new FormData(form);
        const allowed = String(data.get("allowed_discount_percents") ?? "")
          .split(",")
          .map((part) => Number(part.trim()))
          .filter((value) => Number.isInteger(value) && value > 0);
        await updateCouponSettings({
          default_discount_percent: Number(data.get("default_discount_percent")),
          allowed_discount_percents: allowed,
          max_discount_percent: Number(data.get("max_discount_percent")),
        });
        toast.success("Coupon percentages saved.");
        onSaved();
      }}
    >
      <SettingsToggle
        label="Enable coupons"
        description="Turn the entire coupon system on or off."
        defaultChecked={settings.enabled}
        onChange={(checked) => onToggle("enabled", checked)}
      />
      <SettingsToggle
        label="Gstore checkout"
        description="Allow username coupons on merchandise checkout."
        defaultChecked={settings.gstore_enabled}
        onChange={(checked) => onToggle("gstore_enabled", checked)}
      />
      <SettingsToggle
        label="Membership checkout"
        description="Allow username coupons on Basic and Pro membership checkout."
        defaultChecked={settings.membership_enabled}
        onChange={(checked) => onToggle("membership_enabled", checked)}
      />
      <SettingsToggle
        label="Username-specific coupons"
        description="Require the code username to match a registered GVRZE account."
        defaultChecked={settings.username_specific_enabled}
        onChange={(checked) => onToggle("username_specific_enabled", checked)}
      />
      <SettingsToggle
        label="Shared coupons"
        description="Allow a customer to use another customer's personal code. Off by default."
        defaultChecked={settings.shared_coupons_enabled}
        onChange={(checked) => onToggle("shared_coupons_enabled", checked)}
      />
      <SettingsField label="Default discount %" htmlFor="default-discount">
        <Input
          id="default-discount"
          name="default_discount_percent"
          type="number"
          min={1}
          max={90}
          defaultValue={settings.default_discount_percent}
        />
      </SettingsField>
      <SettingsField
        label="Allowed percentages"
        htmlFor="allowed-percents"
        hint="Comma-separated. Example: 5, 10, 15, 20, 25"
      >
        <Input
          id="allowed-percents"
          name="allowed_discount_percents"
          defaultValue={settings.allowed_discount_percents.join(", ")}
        />
      </SettingsField>
      <SettingsField label="Maximum discount %" htmlFor="max-discount">
        <Input
          id="max-discount"
          name="max_discount_percent"
          type="number"
          min={1}
          max={90}
          defaultValue={settings.max_discount_percent}
        />
      </SettingsField>
    </SettingsCard>
  );
}

function DiscountSettingsCard({
  settings,
  onSaved,
}: {
  settings: CouponSettingsRow;
  onSaved: () => void;
}) {
  return (
    <SettingsCard
      title="Discount configuration"
      description="Purchase floors, caps, schedule and usage limits. These apply to every USERNAME+percentage code."
      onSave={async (form) => {
        const data = new FormData(form);
        const types = String(data.get("eligible_checkout_types") ?? "gstore,membership")
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean);
        await updateCouponSettings({
          min_purchase_minor: Math.round(Number(data.get("min_purchase_rupees") || 0) * 100),
          max_discount_minor: Math.round(Number(data.get("max_discount_rupees") || 0) * 100),
          starts_at: String(data.get("starts_at") || "")
            ? new Date(String(data.get("starts_at"))).toISOString()
            : "",
          expires_at: String(data.get("expires_at") || "")
            ? new Date(String(data.get("expires_at"))).toISOString()
            : "",
          max_total_redemptions: String(data.get("max_total_redemptions") || "") || null,
          max_redemptions_per_user: Number(data.get("max_redemptions_per_user") || 1),
          customer_eligibility: String(data.get("customer_eligibility") || "all"),
          eligible_checkout_types: types,
        });
        toast.success("Discount rules saved.");
        onSaved();
      }}
    >
      <SettingsField label="Minimum purchase (₹)" htmlFor="min-purchase">
        <Input
          id="min-purchase"
          name="min_purchase_rupees"
          type="number"
          min={0}
          defaultValue={settings.min_purchase_minor / 100}
        />
      </SettingsField>
      <SettingsField label="Maximum discount amount (₹, 0 = none)" htmlFor="max-amount">
        <Input
          id="max-amount"
          name="max_discount_rupees"
          type="number"
          min={0}
          defaultValue={settings.max_discount_minor / 100}
        />
      </SettingsField>
      <SettingsField label="Start" htmlFor="coupon-start">
        <Input
          id="coupon-start"
          name="starts_at"
          type="datetime-local"
          defaultValue={datetimeLocal(settings.starts_at)}
        />
      </SettingsField>
      <SettingsField label="Expiry" htmlFor="coupon-expiry">
        <Input
          id="coupon-expiry"
          name="expires_at"
          type="datetime-local"
          defaultValue={datetimeLocal(settings.expires_at)}
        />
      </SettingsField>
      <SettingsField label="Maximum total redemptions (blank = unlimited)" htmlFor="max-total">
        <Input
          id="max-total"
          name="max_total_redemptions"
          type="number"
          min={1}
          defaultValue={settings.max_total_redemptions ?? ""}
        />
      </SettingsField>
      <SettingsField label="Maximum redemptions per user" htmlFor="max-user">
        <Input
          id="max-user"
          name="max_redemptions_per_user"
          type="number"
          min={0}
          defaultValue={settings.max_redemptions_per_user}
        />
      </SettingsField>
      <SettingsField label="Customer eligibility (all, new, existing)" htmlFor="eligibility">
        <Input
          id="eligibility"
          name="customer_eligibility"
          defaultValue={settings.customer_eligibility}
        />
      </SettingsField>
      <SettingsField label="Eligible checkouts" htmlFor="eligible-types" hint="gstore, membership">
        <Input
          id="eligible-types"
          name="eligible_checkout_types"
          defaultValue={settings.eligible_checkout_types.join(", ")}
        />
      </SettingsField>
    </SettingsCard>
  );
}

function PromoCouponsCard({
  rows,
  loading,
  onSaved,
}: {
  rows: PromoCouponRow[];
  loading: boolean;
  onSaved: () => void;
}) {
  const mehul = rows.find((row) => row.code === "MEHUL10") ?? rows[0];

  return (
    <SettingsCard
      title="Configured promo codes"
      description="Explicit codes such as MEHUL10. Discount percentages and checkout scope are stored in the database — checkout reads these values server-side."
      saveLabel="Save promo coupon"
      onSave={async (form) => {
        const data = new FormData(form);
        const types = String(data.get("checkout_types") ?? "gstore,membership")
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean);
        await upsertPromoCoupon({
          ...(mehul?.id ? { id: mehul.id } : {}),
          code: String(data.get("code") ?? "").toUpperCase(),
          discount_percent: Number(data.get("discount_percent")),
          active: data.get("active") === "on",
          checkout_types: types,
          label: String(data.get("label") ?? ""),
          success_message: String(data.get("success_message") ?? ""),
        });
        toast.success("Promo coupon saved.");
        onSaved();
      }}
    >
      {loading ? <p className="text-sm text-muted-foreground">Loading promo coupons…</p> : null}
      <SettingsField label="Code" htmlFor="promo-code">
        <Input
          id="promo-code"
          name="code"
          defaultValue={mehul?.code ?? "MEHUL10"}
          placeholder="MEHUL10"
        />
      </SettingsField>
      <SettingsField label="Discount %" htmlFor="promo-percent">
        <Input
          id="promo-percent"
          name="discount_percent"
          type="number"
          min={1}
          max={90}
          defaultValue={mehul?.discount_percent ?? 10}
        />
      </SettingsField>
      <SettingsField
        label="Eligible checkouts"
        htmlFor="promo-checkouts"
        hint="Comma-separated: gstore, membership"
      >
        <Input
          id="promo-checkouts"
          name="checkout_types"
          defaultValue={(mehul?.checkout_types ?? ["gstore", "membership"]).join(", ")}
        />
      </SettingsField>
      <SettingsField label="Label (internal)" htmlFor="promo-label">
        <Input id="promo-label" name="label" defaultValue={mehul?.label ?? "MEHUL10 test coupon"} />
      </SettingsField>
      <SettingsField label="Checkout success message" htmlFor="promo-success">
        <Input
          id="promo-success"
          name="success_message"
          defaultValue={
            mehul?.success_message ?? "MEHUL10 applied – 10% discount unlocked!"
          }
        />
      </SettingsField>
      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="active"
          defaultChecked={mehul?.active ?? true}
          className="mt-0.5"
        />
        <span>
          <span className="font-medium">Active</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            Inactive codes are rejected at checkout.
          </span>
        </span>
      </label>
      {rows.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          {rows.length} configured code{rows.length === 1 ? "" : "s"} in the database. Editing saves
          the selected row (MEHUL10 when present).
        </p>
      ) : null}
    </SettingsCard>
  );
}
