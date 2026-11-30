import { RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";

import { supabase } from "@/lib/supabase/client";

type Summary = {
  users_nearing_rewards: number;
  rewards_unlocked: number;
  rewards_claimed: number;
  total_active_alerts: number;
};

type AlertRow = {
  id: string;
  user_id: string;
  email: string | null;
  user_name: string;
  reward_id: string;
  reward_slug: string;
  reward_name: string;
  required_credits: number;
  current_credits: number;
  credits_remaining: number;
  status: string;
  event_type: string;
  reviewed: boolean;
  created_at: string;
};

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function badgeClass(status: string) {
  const key = status.toUpperCase();
  if (key.includes("NEAR")) return "sar-badge sar-badge--near";
  if (key.includes("UNLOCKED")) return "sar-badge sar-badge--unlocked";
  if (key.includes("CLAIMED")) return "sar-badge sar-badge--claimed";
  return "sar-badge";
}

export function SmartRewardsAlertsPanel() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [rewardFilter, setRewardFilter] = useState("all");
  const [userQuery, setUserQuery] = useState("");
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));

  const range = useMemo(() => {
    const from = new Date(`${fromDate}T00:00:00.000Z`).toISOString();
    const to = new Date(`${toDate}T23:59:59.999Z`).toISOString();
    return { from, to };
  }, [fromDate, toDate]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const statusArg =
        statusFilter === "all"
          ? null
          : statusFilter === "near"
            ? "NEAR_REWARD"
            : statusFilter === "unlocked"
              ? "REWARD_UNLOCKED"
              : "REWARD_CLAIMED";

      const [summaryRes, listRes] = await Promise.all([
        (supabase as unknown as { rpc: (n: string, a: object) => Promise<{ data: Summary | null; error: { message: string } | null }> }).rpc(
          "admin_smart_reward_alerts_summary",
          { _from: range.from, _to: range.to },
        ),
        (supabase as unknown as {
          rpc: (n: string, a: object) => Promise<{ data: AlertRow[] | null; error: { message: string } | null }>;
        }).rpc("admin_list_smart_reward_alerts", {
          _from: range.from,
          _to: range.to,
          _status: statusArg,
          _reward_slug: rewardFilter === "all" ? null : rewardFilter,
          _user_query: userQuery.trim() || null,
          _limit: 200,
        }),
      ]);

      if (summaryRes.error) throw new Error(summaryRes.error.message);
      if (listRes.error) throw new Error(listRes.error.message);
      setSummary(summaryRes.data);
      setRows(Array.isArray(listRes.data) ? listRes.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load smart reward alerts");
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to, rewardFilter, statusFilter, userQuery]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markReviewed(eventId: string) {
    const { error: rpcError } = await (supabase as unknown as {
      rpc: (n: string, a: object) => Promise<{ error: { message: string } | null }>;
    }).rpc("admin_mark_smart_reward_alert_reviewed", { p_event_id: eventId });
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setRows((prev) =>
      prev.map((row) => (row.id === eventId ? { ...row, reviewed: true } : row)),
    );
  }

  return (
    <div className="sar-panel space-y-6">
      <header className="sar-head">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#666]">
            Smart rewards alerts
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-black">Reward proximity</h2>
          <p className="mt-1 max-w-2xl text-sm text-[#555]">
            Live records from credit balance changes — nearing threshold, unlock eligibility, and claims.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-[#ddd] bg-white px-4 py-2 text-sm font-medium text-[#222]"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Refresh
        </button>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : null}

      <div className="sar-summary-grid">
        {[
          { label: "Users nearing rewards", value: summary?.users_nearing_rewards ?? "—" },
          { label: "Rewards unlocked", value: summary?.rewards_unlocked ?? "—" },
          { label: "Rewards claimed", value: summary?.rewards_claimed ?? "—" },
          { label: "Total active alerts", value: summary?.total_active_alerts ?? "—" },
        ].map((card) => (
          <article key={card.label} className="sar-summary-card">
            <p className="sar-summary-label">{card.label}</p>
            <p className="sar-summary-value">{card.value}</p>
          </article>
        ))}
      </div>

      <div className="sar-filters">
        <div className="sar-filter">
          <label htmlFor="sar-from">From</label>
          <input id="sar-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div className="sar-filter">
          <label htmlFor="sar-to">To</label>
          <input id="sar-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div className="sar-filter">
          <label htmlFor="sar-status">Status</label>
          <select id="sar-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="near">Near reward</option>
            <option value="unlocked">Unlocked</option>
            <option value="claimed">Claimed</option>
          </select>
        </div>
        <div className="sar-filter">
          <label htmlFor="sar-reward">Reward</label>
          <select id="sar-reward" value={rewardFilter} onChange={(e) => setRewardFilter(e.target.value)}>
            <option value="all">All rewards</option>
            <option value="ps5">PS5</option>
            <option value="iphone-duo">iPhone Duo</option>
          </select>
        </div>
        <div className="sar-filter sar-filter--grow">
          <label htmlFor="sar-user">User search</label>
          <div className="sar-search">
            <Search className="h-4 w-4 text-[#888]" strokeWidth={1.75} aria-hidden />
            <input
              id="sar-user"
              type="search"
              placeholder="Email, username, or user ID"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="sar-table-wrap">
        <table className="sar-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Reward</th>
              <th>Required</th>
              <th>Balance</th>
              <th>Remaining</th>
              <th>Status</th>
              <th>When</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="sar-empty">
                  {loading ? "Loading alerts…" : "No alerts in this range."}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <p className="sar-user-name">{row.user_name}</p>
                    <p className="sar-user-meta">{row.email ?? row.user_id}</p>
                  </td>
                  <td>
                    <p className="sar-reward-name">{row.reward_name}</p>
                    <p className="sar-user-meta">{row.reward_slug}</p>
                  </td>
                  <td>{row.required_credits.toLocaleString("en-IN")}</td>
                  <td>{row.current_credits.toLocaleString("en-IN")}</td>
                  <td>{row.credits_remaining.toLocaleString("en-IN")}</td>
                  <td>
                    <span className={badgeClass(row.status)}>{row.status}</span>
                  </td>
                  <td>{formatWhen(row.created_at)}</td>
                  <td className="sar-actions">
                    <Link to="/admin" search={{ user: row.user_id }} className="sar-link">
                      View
                    </Link>
                    {!row.reviewed ? (
                      <button type="button" className="sar-link" onClick={() => void markReviewed(row.id)}>
                        Mark reviewed
                      </button>
                    ) : (
                      <span className="sar-reviewed">Reviewed</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .sar-panel { padding: 0.25rem 0 2rem; }
        .sar-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 1rem; }
        .sar-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 0.75rem; }
        .sar-summary-card { border: 1px solid #e8e8e8; border-radius: 14px; background: #fff; padding: 1rem 1.1rem; box-shadow: 0 12px 28px -22px rgb(17 17 17 / 0.25); }
        .sar-summary-label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.14em; color: #666; }
        .sar-summary-value { margin-top: 0.35rem; font-size: 1.6rem; font-weight: 600; color: #111; }
        .sar-filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 0.75rem; align-items: end; }
        .sar-filter label { display: block; margin-bottom: 0.35rem; font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.12em; color: #666; }
        .sar-filter input, .sar-filter select { width: 100%; border: 1px solid #ddd; border-radius: 10px; background: #fff; padding: 0.55rem 0.7rem; font-size: 0.86rem; }
        .sar-filter--grow { grid-column: span 2; min-width: 14rem; }
        .sar-search { display: flex; align-items: center; gap: 0.45rem; border: 1px solid #ddd; border-radius: 10px; background: #fff; padding: 0.45rem 0.7rem; }
        .sar-search input { border: 0; padding: 0.15rem 0; width: 100%; outline: none; font-size: 0.86rem; }
        .sar-table-wrap { overflow: auto; border: 1px solid #e8e8e8; border-radius: 14px; background: #fff; }
        .sar-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
        .sar-table th, .sar-table td { padding: 0.75rem 0.85rem; text-align: left; border-bottom: 1px solid #f0f0f0; vertical-align: top; }
        .sar-table th { font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em; color: #666; background: #fafafa; }
        .sar-user-name, .sar-reward-name { font-weight: 600; color: #111; }
        .sar-user-meta { font-size: 0.74rem; color: #777; margin-top: 0.15rem; word-break: break-all; }
        .sar-empty { text-align: center; color: #666; padding: 2rem !important; }
        .sar-badge { display: inline-flex; border-radius: 999px; padding: 0.2rem 0.55rem; font-size: 0.68rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; border: 1px solid #ddd; }
        .sar-badge--near { background: #fff8e8; border-color: #f0d59b; color: #7a4d00; }
        .sar-badge--unlocked { background: #eef8f0; border-color: #b9dfc0; color: #1f5f2d; }
        .sar-badge--claimed { background: #eef2ff; border-color: #c6cffc; color: #243b9b; }
        .sar-actions { display: flex; flex-direction: column; gap: 0.35rem; min-width: 6.5rem; }
        .sar-link { font-size: 0.78rem; font-weight: 600; color: #111; text-decoration: underline; text-underline-offset: 2px; background: none; border: 0; cursor: pointer; text-align: left; padding: 0; }
        .sar-reviewed { font-size: 0.72rem; color: #777; }
      `}</style>
    </div>
  );
}