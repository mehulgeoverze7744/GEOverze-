import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { adminKeys } from "@/lib/admin/keys";
import { useAdminRealtime } from "@/lib/admin/realtime";

import { fetchDashboardMetrics, fetchGrowthSeries } from "./api";
import { resolveDateRange, toRpcRange, type DatePreset } from "./dateRange";

export function useDashboard(preset: DatePreset = "30d", customFrom = "", customTo = "") {
  const range = useMemo(
    () => resolveDateRange(preset, new Date(), customFrom, customTo),
    [preset, customFrom, customTo],
  );
  const rpc = toRpcRange(range);

  const metrics = useQuery({
    queryKey: adminKeys.dashboardRange(rpc._from, rpc._to),
    queryFn: () => fetchDashboardMetrics(range),
  });
  const growth = useQuery({
    queryKey: adminKeys.growthRange(rpc._from, rpc._to),
    queryFn: () => fetchGrowthSeries(range),
  });

  useAdminRealtime("gstore_orders", [adminKeys.dashboard, adminKeys.growth]);
  useAdminRealtime("content_reports", [adminKeys.dashboard]);
  useAdminRealtime("support_tickets", [adminKeys.dashboard]);
  useAdminRealtime("user_subscriptions", [adminKeys.dashboard]);

  return {
    range,
    metrics: metrics.data,
    growth: growth.data,
    loading: metrics.isLoading || growth.isLoading,
    error:
      metrics.error instanceof Error
        ? metrics.error.message
        : growth.error instanceof Error
          ? growth.error.message
          : null,
    refetch: () => {
      void metrics.refetch();
      void growth.refetch();
    },
  };
}

export function useDashboardRangeState(initial: DatePreset = "30d") {
  const [preset, setPreset] = useState<DatePreset>(initial);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  return { preset, setPreset, customFrom, setCustomFrom, customTo, setCustomTo };
}
