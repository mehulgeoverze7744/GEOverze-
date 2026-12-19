-- Phase 4D migration verification (READ-ONLY). Do not run against production without approval.
-- Migration: 20261220140000_admin_gstore_fulfillment_slug_resolve.sql

-- ========== PRE-APPLY (baseline) ==========

-- Resolver should not exist yet (expect 0 rows if migration not applied).
SELECT EXISTS (
  SELECT 1
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'gstore_resolve_fulfillment_slug'
) AS resolver_exists_pre;

-- Confirm admin RPCs exist and still require admin gate in source migration history.
SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'admin_list_gstore_shipping_summaries',
    'admin_get_gstore_order_shipping_detail'
  )
ORDER BY p.proname;

-- ORBIT alias behaviour baseline on order lines (read-only; does not update rows).
SELECT product_slug, COUNT(*)::int AS line_count
FROM public.gstore_order_items
WHERE product_slug IN ('new-age-tshirt', 'orbit-tshirt')
GROUP BY product_slug
ORDER BY product_slug;

-- ========== POST-APPLY (after migration) ==========

-- Resolver returns canonical slug only for legacy ORBIT line slug.
SELECT public.gstore_resolve_fulfillment_slug('new-age-tshirt') AS legacy_mapped,
       public.gstore_resolve_fulfillment_slug('orbit-tshirt') AS canonical_unchanged,
       public.gstore_resolve_fulfillment_slug('off-the-map') AS other_unchanged;

-- Resolver should not be executable by PUBLIC (no grant to anon/authenticated).
SELECT has_function_privilege('public', 'public.gstore_resolve_fulfillment_slug(text)', 'EXECUTE')
  AS public_can_execute_resolver;

SELECT has_function_privilege('authenticated', 'public.gstore_resolve_fulfillment_slug(text)', 'EXECUTE')
  AS authenticated_can_execute_resolver;

-- Admin RPC ACLs unchanged pattern: authenticated yes, anon no.
SELECT p.proname,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'admin_list_gstore_shipping_summaries',
    'admin_get_gstore_order_shipping_detail'
  )
ORDER BY p.proname;

-- Sample logistics check: legacy ORBIT orders should not flag incomplete when orbit-tshirt row is ready.
-- (Adjust order_id to a known legacy-slug paid order in your environment.)
-- SELECT o.order_number,
--        EXISTS (
--          SELECT 1 FROM gstore_order_items i
--          LEFT JOIN gstore_product_fulfillment f
--            ON f.product_slug = public.gstore_resolve_fulfillment_slug(i.product_slug)
--          WHERE i.order_id = o.id
--            AND (f.product_slug IS NULL OR (f.requires_shipping AND NOT f.logistics_ready))
--        ) AS logistics_incomplete
-- FROM gstore_orders o
-- WHERE o.order_number = 'GV-10008';