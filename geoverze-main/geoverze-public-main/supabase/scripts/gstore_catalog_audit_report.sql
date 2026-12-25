-- Read-only audit: live shelf vs Postgres catalogue (run in SQL editor before cleanup).
-- Source of truth for physical SKUs: gstore_purchasable_physical_shipping_slugs() + shoppable stickers.

WITH live_physical AS (
  SELECT unnest(public.gstore_purchasable_physical_shipping_slugs()) AS slug
),
live_stickers AS (
  SELECT unnest(
    ARRAY[
      'different-by-default',
      'off-the-map',
      'main-character-energy',
      'the-random-archive'
    ]::text[]
  ) AS slug
),
live_shelf AS (
  SELECT slug FROM live_physical
  UNION
  SELECT slug FROM live_stickers
),
order_hits AS (
  SELECT product_slug, count(*) AS order_lines
  FROM (
    SELECT product_slug FROM public.gstore_order_items
    UNION ALL
    SELECT sp.slug
    FROM public.store_order_lines sol
    JOIN public.store_products sp ON sp.id = sol.product_id
  ) o
  GROUP BY product_slug
),
entitlement_hits AS (
  SELECT sp.slug, count(ue.id) AS entitlements
  FROM public.user_entitlements ue
  JOIN public.store_products sp ON sp.id = ue.product_id
  GROUP BY sp.slug
)
SELECT
  sp.id AS product_id,
  sp.slug,
  sp.name,
  coalesce(sp.metadata->>'category', '—') AS category,
  'store_products' AS collection,
  CASE WHEN sp.active THEN 'active' ELSE 'inactive' END AS db_status,
  coalesce(oh.order_lines, 0) AS order_lines,
  coalesce(eh.entitlements, 0) AS entitlements,
  CASE
    WHEN sp.slug IN ('monogram-starlight', 'monogram-espresso') THEN 'KEEP'
    WHEN sp.active AND sp.slug IN (SELECT slug FROM live_shelf) THEN 'KEEP'
    WHEN coalesce(oh.order_lines, 0) > 0 OR coalesce(eh.entitlements, 0) > 0 THEN 'ARCHIVE'
    WHEN sp.active THEN 'ARCHIVE'
    ELSE 'KEEP (already inactive)'
  END AS recommended_action
FROM public.store_products sp
LEFT JOIN order_hits oh ON oh.product_slug = sp.slug
LEFT JOIN entitlement_hits eh ON eh.slug = sp.slug
ORDER BY recommended_action, sp.slug;

-- Active INR prices that are not on the live physical/sticker shelf
SELECT
  pe.product_slug,
  pe.price_minor,
  pe.is_active,
  CASE
    WHEN pe.product_slug IN (SELECT slug FROM live_shelf) THEN 'KEEP'
    WHEN pe.product_slug IN ('monogram-starlight', 'monogram-espresso') THEN 'KEEP'
    ELSE 'DEACTIVATE'
  END AS recommended_action
FROM public.gstore_price_entries pe
WHERE pe.currency_code = 'INR'
  AND pe.is_active = true
ORDER BY recommended_action DESC, pe.product_slug;