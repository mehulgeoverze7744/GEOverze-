import { useEffect, useState } from "react";
import { toast } from "sonner";

import { retryMembershipEmailFn } from "@/features/admin/lib/membershipEmailAdmin.server";
import { supabase } from "@/lib/supabase/client";

type EmailRow = {
  id: string;
  customer_name: string | null;
  email: string | null;
  plan_tier: string | null;
  billing_interval: string | null;
  amount_minor: number | null;
  currency: string | null;
  transaction_id: string | null;
  kind: string;
  status: string;
  sent_at: string | null;
  delivered_at: string | null;
  failure_reason: string | null;
  attempt_count: number | null;
  created_at: string;
};

const STATUS_FILTERS = ["all", "pending", "sent", "delivered", "failed", "bounced"] as const;

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function formatWhen(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAmount(amountMinor: number | null, currency: string | null) {
  if (amountMinor == null) return "—";
  const code = (currency ?? "INR").toUpperCase();
  const major = amountMinor / 100;
  if (code === "INR") return `₹${major.toLocaleString("en-IN")}`;
  return `${major.toFixed(2)} ${code}`;
}

export function MembershipEmailDeliveryPanel() {
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [rows, setRows] = useState<EmailRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcError } = await supabase.rpc(
        "admin_list_membership_emails" as never,
        status === "all" ? {} : { _status: status },
      );
      if (rpcError) throw rpcError;
      setRows(asArray<EmailRow>(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load membership emails");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function retry(id: string) {
    setRetryingId(id);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Sign in again to retry.");
      const result = await retryMembershipEmailFn({
        data: { access_token: accessToken, notice_id: id },
      });
      if (!result.ok) {
        toast.error(result.result === "skipped" ? "This email cannot be retried." : "Retry failed.");
        return;
      }
      toast.success("Retry queued.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Retry failed.");
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStatus(item)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              status === item ? "border-foreground bg-foreground text-background" : "border-bronze/25"
            }`}
          >
            {item}
          </button>
        ))}
        {loading ? <span className="self-center text-[11px] text-foreground/50">Loading…</span> : null}
      </div>
      {error ? <p className="mb-4 text-sm text-red-700">{error}</p> : null}
      <div className="overflow-x-auto rounded-xl border border-bronze/20">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-charcoal/30 text-[10px] uppercase tracking-[0.16em] text-foreground/50">
            <tr>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Plan</th>
              <th className="px-3 py-2">Billing</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Transaction</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Sent</th>
              <th className="px-3 py-2">Delivered</th>
              <th className="px-3 py-2">Failure</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-3 py-6 text-foreground/50" colSpan={11}>
                  No membership emails yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t border-bronze/15">
                  <td className="px-3 py-2 font-medium">{row.customer_name ?? "—"}</td>
                  <td className="px-3 py-2">{row.email ?? "—"}</td>
                  <td className="px-3 py-2 capitalize">{row.plan_tier ?? "—"}</td>
                  <td className="px-3 py-2 capitalize">{row.billing_interval ?? "—"}</td>
                  <td className="px-3 py-2">{formatAmount(row.amount_minor, row.currency)}</td>
                  <td className="px-3 py-2 font-mono text-[10px]">{row.transaction_id ?? "—"}</td>
                  <td className="px-3 py-2">{row.status}</td>
                  <td className="px-3 py-2">{formatWhen(row.sent_at)}</td>
                  <td className="px-3 py-2">{formatWhen(row.delivered_at)}</td>
                  <td className="px-3 py-2 text-red-700">{row.failure_reason ?? "—"}</td>
                  <td className="px-3 py-2">
                    {row.status === "failed" ? (
                      <button
                        type="button"
                        disabled={retryingId === row.id}
                        onClick={() => void retry(row.id)}
                        className="rounded-lg border border-bronze/25 px-2 py-1 text-[10px] font-semibold"
                      >
                        {retryingId === row.id ? "Retrying…" : "Retry"}
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
