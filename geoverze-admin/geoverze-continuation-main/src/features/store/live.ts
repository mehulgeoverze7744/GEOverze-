import {
  fetchAllGstoreOrderItems,
  fetchCreditOrders,
  fetchEntitlements,
  fetchGstoreOrders,
  fetchGstorePrices,
  fetchStoreProducts,
} from "@/features/commerce/api";
import { filterLegitimateStoreProductRows } from "@/features/catalog/catalogAvailability";
import { groupGstoreOrderLinesByOrderId } from "@/features/store/mapGstoreOrderLines";
import {
  fetchGstoreShippingLogisticsCatalog,
  fetchGstoreShippingSummaries,
} from "@/features/commerce/shippingApi";
import {
  indexFulfillmentRowsForOrderLines,
  orderLogisticsIncomplete,
} from "@/features/store/gstoreFulfillmentSlug";
import { mergeShippingSummary } from "@/features/store/shipmentFilters";
import type { FulfillmentRow, ShippingSummaryRow } from "@/features/store/shipment-types";
import { aggregatePaidProductSales } from "@/features/store/productSales";
import { mapGstoreOrderMoney } from "@/features/store/gstoreOrderTotals";
import type { OrderStatus, RedemptionItem, StoreOrder, StoreProduct } from "@/features/store/types";

function productStatus(active: boolean): StoreProduct["status"] {
  return active ? "published" : "archived";
}

function activePriceBySlug(
  prices: Awaited<ReturnType<typeof fetchGstorePrices>>,
): Map<string, number> {
  const map = new Map<string, number>();
  const active = prices
    .filter((entry) => entry.is_active)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  for (const entry of active) {
    if (!map.has(entry.product_slug)) {
      map.set(entry.product_slug, Number(entry.price_minor));
    }
  }
  return map;
}

export async function fetchMappedStoreProducts(): Promise<StoreProduct[]> {
  const [rows, prices, orders, items] = await Promise.all([
    fetchStoreProducts(),
    fetchGstorePrices(),
    fetchGstoreOrders(),
    fetchAllGstoreOrderItems(),
  ]);
  const priceMinorBySlug = activePriceBySlug(prices);
  const paidOrderIds = new Set(
    orders.filter((order) => order.payment_status === "paid" && !order.is_mock).map((order) => order.id),
  );
  const sales = aggregatePaidProductSales(
    items
      .filter((item) => paidOrderIds.has(item.order_id))
      .map((item) => ({
        product_slug: item.product_slug,
        quantity: item.quantity,
        unit_price_minor: Number(item.unit_price_minor),
        line_total_minor: item.line_total_minor != null ? Number(item.line_total_minor) : null,
        created_at: item.created_at,
      })),
  );
  return filterLegitimateStoreProductRows(rows).map((row) => {
    const priceMinor = priceMinorBySlug.get(row.slug) ?? 0;
    const metadata = (row.metadata ?? {}) as {
      category?: string;
      group?: string;
      featured?: boolean;
      stock?: string | number;
      image?: string;
    };
    const sold = sales.get(row.slug);
    const soldOut = metadata.stock === "sold-out";
    const low = metadata.stock === "low";
    const numericStock = typeof metadata.stock === "number" ? metadata.stock : 0;
    return {
      id: row.id,
      name: row.name,
      sku: row.slug,
      type: row.fulfillment_type === "physical" ? "Physical" : "Digital",
      category: metadata.category ?? "rewards",
      collection: metadata.group ?? "GEOstore",
      description: row.description,
      price: priceMinor / 100,
      compareAtPrice: 0,
      discountPercent: 0,
      creditPrice: row.credit_price,
      stock: soldOut ? 0 : numericStock,
      stockStatus: soldOut ? "Out of stock" : low ? "Low stock" : "In stock",
      status: productStatus(row.active),
      featured: Boolean(metadata.featured),
      available: row.active,
      images: typeof metadata.image === "string" && metadata.image ? [metadata.image] : [],
      variants: [],
      shippingClass: row.fulfillment_type,
      unitsSold: sold?.unitsSold ?? 0,
      revenue: (sold?.revenueMinor ?? 0) / 100,
      revenueSeries: sold?.revenueSeries ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });
}

export async function fetchMappedRedemptions(): Promise<RedemptionItem[]> {
  const [products, entitlements, creditOrders] = await Promise.all([
    fetchStoreProducts(),
    fetchEntitlements(),
    fetchCreditOrders(),
  ]);
  const claimsByKey = new Map<string, { count: number; last: string }>();
  for (const row of entitlements) {
    const key = row.product_slug ?? row.product_id;
    const current = claimsByKey.get(key) ?? { count: 0, last: row.granted_at };
    current.count += 1;
    if (row.granted_at > current.last) current.last = row.granted_at;
    claimsByKey.set(key, current);
    claimsByKey.set(row.product_id, current);
  }
  for (const order of creditOrders) {
    const last = order.created_at;
    const lines =
      (
        order as typeof order & {
          store_order_lines?: Array<{ product_id: string; quantity: number }>;
        }
      ).store_order_lines ?? [];
    for (const line of lines) {
      const key = line.product_id;
      const current = claimsByKey.get(key) ?? { count: 0, last };
      current.count += line.quantity;
      if (last > current.last) current.last = last;
      claimsByKey.set(key, current);
    }
  }
  return filterLegitimateStoreProductRows(products)
    .filter((row) => row.credit_price > 0)
    .map((row) => {
      const claims = claimsByKey.get(row.slug) ?? claimsByKey.get(row.id);
      return {
        id: row.id,
        name: row.name,
        category: ((row.metadata ?? {}) as { category?: string }).category ?? "rewards",
        creditsRequired: row.credit_price,
        stock: 0,
        available: row.active,
        status: row.active ? "available" : "archived",
        redemptions: claims?.count ?? 0,
        lastRedeemedAt: claims?.last ?? row.updated_at,
      };
    });
}

function mapOrderStatus(value: string, paymentStatus: string): OrderStatus {
  if (value === "shipped" || value === "delivered") return "shipped";
  if (value === "cancelled") return "cancelled";
  if (value === "refunded") return "refunded";
  if (paymentStatus === "paid" || value === "confirmed" || value === "processing") return "paid";
  return "pending";
}

function parseFulfillmentCatalog(raw: unknown): FulfillmentRow[] {
  if (!Array.isArray(raw)) return [];
  return raw as FulfillmentRow[];
}

export function applyOrbitAwareLogisticsToSummary(
  summary: ShippingSummaryRow | undefined,
  lineSlugs: string[],
  catalog: FulfillmentRow[],
): ShippingSummaryRow | undefined {
  if (!summary || lineSlugs.length === 0 || catalog.length === 0) return summary;
  const byLine = indexFulfillmentRowsForOrderLines(catalog, lineSlugs);
  return {
    ...summary,
    logistics_incomplete: orderLogisticsIncomplete(lineSlugs, byLine),
  };
}

export async function fetchMappedGstoreOrders(): Promise<StoreOrder[]> {
  const [rows, summaries, itemRows, catalogRaw] = await Promise.all([
    fetchGstoreOrders(),
    fetchGstoreShippingSummaries().catch(() => []),
    fetchAllGstoreOrderItems(),
    fetchGstoreShippingLogisticsCatalog().catch(() => []),
  ]);
  const catalog = parseFulfillmentCatalog(catalogRaw);
  const byOrder = new Map(summaries.map((s) => [s.order_id, s]));
  const linesByOrder = groupGstoreOrderLinesByOrderId(itemRows);

  return rows.map((row) => {
    const lines = linesByOrder.get(row.id) ?? [];
    const lineSlugs = lines.map((line) => line.product_slug);
    const summary = applyOrbitAwareLogisticsToSummary(byOrder.get(row.id), lineSlugs, catalog);
    const shipping = mergeShippingSummary(row.id, summary);
    const money = mapGstoreOrderMoney(row);
    return {
      id: row.id,
      customer: row.customer_name,
      email: row.customer_email,
      channel: "Gstore",
      status: mapOrderStatus(row.order_status, row.payment_status),
      lines: linesByOrder.get(row.id) ?? [],
      subtotal: money.subtotal,
      shipping: money.shipping,
      discount: money.discount,
      total: money.total,
      couponCode: null,
      shippingAddress: `${row.shipping_line1}, ${row.shipping_city}`,
      placedAt: row.created_at,
      updatedAt: row.updated_at,
      orderNumber: row.order_number,
      paymentStatus: row.payment_status,
      shipmentStatus: shipping.shipmentStatus,
      courierName: shipping.courierName,
      awb: shipping.awb,
      trackingAvailable: shipping.trackingAvailable,
      orderEmailStatus: shipping.orderEmailStatus,
      logisticsIncomplete: shipping.logisticsIncomplete,
      shipmentFilterBucket: shipping.shipmentFilterBucket,
      timeline: [
        {
          id: `${row.id}-created`,
          actor: "system",
          action: `Order ${row.order_status}`,
          target: row.order_number,
          time: row.created_at,
        },
      ],
    };
  });
}