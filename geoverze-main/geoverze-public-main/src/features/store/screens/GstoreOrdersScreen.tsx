/**
 * GstoreOrdersScreen — /gstore/orders (Figma 131:109)
 *
 * Existing order history from gstore_orders, restyled for the account redesign.
 * Empty-state copy follows the Figma frame; order data still comes from Supabase.
 */

import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase/client";
import { selectUser, useAuthStore } from "@/stores/authStore";

import { GstoreOrdersProductShowcase } from "../components/GstoreOrdersProductShowcase";
import { getMyGstoreOrdersFn, type GstoreOrderRow } from "../lib/gstoreServerFns";
import { displayGstoreProductName, formatInrPaise } from "../lib/gstoreProductPrices";
import { StorefrontNav } from "../storefront/StorefrontNav";
import { GstoreOrderStatusBadge, GstorePaymentBadge } from "./gstoreOrderUi";

import "../storefront/storefront.css";
import "../storefront/gstore-account.css";
import "../storefront/gstore-orders.css";

function GstoreOrderCard({ order }: { order: GstoreOrderRow }) {
  return (
    <article className="gstore-orders-card">
      <div className="gstore-orders-card-top">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="gstore-orders-card-number">{order.order_number}</p>
            <GstoreOrderStatusBadge status={order.order_status} />
            {order.is_mock ? (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-amber-700 ring-1 ring-inset ring-amber-100">
                Test
              </span>
            ) : null}
          </div>
          <p className="gstore-orders-card-date">
            {new Date(order.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div>
          <p className="gstore-orders-card-total">{formatInrPaise(order.total_minor)}</p>
          <div className="mt-1.5 flex justify-end">
            <GstorePaymentBadge status={order.payment_status} />
          </div>
        </div>
      </div>

      {order.items.length > 0 ? (
        <div className="gstore-orders-card-items">
          {order.items.slice(0, 3).map((item) => (
            <div key={item.id} className="gstore-orders-card-item">
              <div className="gstore-orders-card-item-name">
                {displayGstoreProductName(item.product_slug, item.product_name)}
                {Object.entries(item.options ?? {}).length > 0 ? (
                  <p className="gstore-orders-card-item-meta">
                    {Object.entries(item.options)
                      .map(([key, value]) => `${key}: ${value}`)
                      .join(" · ")}
                  </p>
                ) : null}
              </div>
              <span className="gstore-orders-card-item-qty">
                ×{item.quantity} {formatInrPaise(item.line_total_minor)}
              </span>
            </div>
          ))}
          {order.items.length > 3 ? (
            <p className="gstore-orders-card-item-meta">
              +{order.items.length - 3} more item{order.items.length - 3 > 1 ? "s" : ""}
            </p>
          ) : null}
        </div>
      ) : null}

      {order.tracking_number ? (
        <p className="gstore-orders-card-track">Tracking: {order.tracking_number}</p>
      ) : null}

      <Link
        to="/gstore/order/$orderId"
        params={{ orderId: order.id }}
        className="gstore-orders-card-link"
      >
        View details
      </Link>
    </article>
  );
}

function BrowseCatalogueButton() {
  return (
    <Link to="/gstore/browse" className="gstore-orders-empty-cta">
      Browse the catalogue
    </Link>
  );
}

export function GstoreOrdersScreen() {
  const user = useAuthStore(selectUser);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setAccessToken(data.session?.access_token ?? null);
    });
  }, []);

  const { data: orders, isLoading, error } = useQuery({
    queryKey: ["myGstoreOrders", user?.id],
    queryFn: () =>
      getMyGstoreOrdersFn({
        data: { access_token: accessToken!, limit: 20, offset: 0 },
      }),
    enabled: Boolean(user && accessToken),
    staleTime: 30_000,
  });

  const loadingOrders = Boolean(user) && (!accessToken || isLoading);
  const showEmptyLayout = !user || loadingOrders || Boolean(error) || !orders || orders.length === 0;

  return (
    <div id="gvrze-storefront" className="gvrze-gstore-account gvrze-gstore-orders">
      <StorefrontNav variant="solid" chrome="account" />
      <main className="gstore-orders-page">
        <div className={showEmptyLayout ? "gstore-orders-body gstore-orders-body--empty" : "gstore-orders-body"}>
          <h1 className="gstore-orders-title">My Orders</h1>

          {!user ? (
            <div className="gstore-orders-empty">
              <p className="gstore-orders-empty-title">Sign in to view orders</p>
              <p className="gstore-orders-empty-copy">
                Your order history is available once you&apos;re signed in.
              </p>
              <Link
                to="/auth/login"
                search={{ redirect: "/gstore/orders" }}
                className="gstore-orders-empty-cta"
              >
                Sign in
              </Link>
            </div>
          ) : loadingOrders ? (
            <p className="gstore-orders-status">Loading orders…</p>
          ) : error ? (
            <div className="gstore-orders-empty">
              <p className="gstore-orders-empty-title">Couldn&apos;t load orders</p>
              <p className="gstore-orders-empty-copy">
                There was a problem fetching your orders. Please try again.
              </p>
            </div>
          ) : !orders || orders.length === 0 ? (
            <div className="gstore-orders-empty">
              <p className="gstore-orders-empty-title">Your cart is empty</p>
              <p className="gstore-orders-empty-copy">
                Explore the collection and add something worth carrying.
              </p>
              <BrowseCatalogueButton />
            </div>
          ) : (
            <div className="gstore-orders-list">
              {orders.map((order) => (
                <GstoreOrderCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </div>

        <GstoreOrdersProductShowcase />
      </main>
    </div>
  );
}
