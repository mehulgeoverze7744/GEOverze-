import type { StoreOrder, StoreProduct } from "@/features/store/types";

export interface StoreStatsSummary {
  totalProducts: number;
  published: number;
  outOfStock: number;
  featured: number;
  orders: number;
  revenue: number;
  refunded: number;
  averageOrder: number;
}

export function summarizeStore(products: StoreProduct[], orders: StoreOrder[]): StoreStatsSummary {
  const paid = orders.filter((order) => order.status === "paid" || order.status === "shipped");
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);
  return {
    totalProducts: products.length,
    published: products.filter((product) => product.status === "published").length,
    outOfStock: products.filter((product) => product.stockStatus === "Out of stock").length,
    featured: products.filter((product) => product.featured).length,
    orders: orders.length,
    revenue,
    refunded: orders.filter((order) => order.status === "refunded").length,
    averageOrder: paid.length ? Math.round(revenue / paid.length) : 0,
  };
}

function normalize(values: number[]) {
  const max = Math.max(1, ...values);
  return values.map((value) => Math.round((value / max) * 100));
}

export function storeRevenueSeries(products: StoreProduct[]) {
  const totals = Array.from({ length: 12 }, (_, month) =>
    products.reduce((sum, product) => sum + (product.revenueSeries[month] ?? 0), 0),
  );
  return normalize(totals);
}

export function storeCategorySeries(products: StoreProduct[]) {
  const labels = [...new Set(products.map((product) => product.category).filter(Boolean))];
  const counts = labels.map((label) => products.filter((product) => product.category === label).length);
  return { labels: labels.map((label) => label.split(" ")[0] ?? label), series: normalize(counts) };
}

export function orderStatusSeries(orders: StoreOrder[]) {
  const labels = ["pending", "paid", "shipped", "refunded", "cancelled"] as const;
  const counts = labels.map((label) => orders.filter((order) => order.status === label).length);
  return { labels: labels.map((label) => label.slice(0, 4)), series: normalize(counts) };
}

export function topProducts(products: StoreProduct[], limit = 5) {
  return [...products].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export function findProduct(list: StoreProduct[], id: string) {
  return list.find((product) => product.id === id || product.sku === id);
}

export function findOrder(list: StoreOrder[], id: string) {
  return list.find((order) => order.id === id);
}
