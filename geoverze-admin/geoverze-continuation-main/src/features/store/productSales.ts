export type PaidOrderLine = {
  product_slug: string;
  quantity: number;
  unit_price_minor: number;
  line_total_minor?: number | null;
  created_at: string;
};

export type ProductSales = {
  unitsSold: number;
  revenueMinor: number;
  revenueSeries: number[];
};

const MONTHS = 12;

function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

function lastMonthKeys(now = new Date()): string[] {
  const keys: string[] = [];
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  for (let i = MONTHS - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(year, month - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

export function aggregatePaidProductSales(
  lines: PaidOrderLine[],
  now = new Date(),
): Map<string, ProductSales> {
  const months = lastMonthKeys(now);
  const bySlug = new Map<string, ProductSales>();

  for (const line of lines) {
    const slug = line.product_slug;
    const current = bySlug.get(slug) ?? {
      unitsSold: 0,
      revenueMinor: 0,
      revenueSeries: Array.from({ length: MONTHS }, () => 0),
    };
    const qty = Math.max(0, Number(line.quantity) || 0);
    const lineTotal =
      typeof line.line_total_minor === "number"
        ? line.line_total_minor
        : qty * (Number(line.unit_price_minor) || 0);
    current.unitsSold += qty;
    current.revenueMinor += lineTotal;
    const idx = months.indexOf(monthKey(line.created_at));
    if (idx >= 0) current.revenueSeries[idx] = (current.revenueSeries[idx] ?? 0) + lineTotal;
    bySlug.set(slug, current);
  }

  return bySlug;
}

export function monthLabels(now = new Date()): string[] {
  return lastMonthKeys(now).map((key) => {
    const [year, month] = key.split("-");
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
    return date.toLocaleString("en-IN", { month: "short", timeZone: "UTC" });
  });
}
