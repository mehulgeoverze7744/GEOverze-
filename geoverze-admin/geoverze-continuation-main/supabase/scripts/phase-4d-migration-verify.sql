-- Phase 4D migration verification (READ-ONLY queries). Do not apply DDL from this file.
-- Migration: 20261220140000_admin_gstore_fulfillment_slug_resolve.sql

-- ========== PRE-APPLY (baseline) ==========

SELECT EXISTS (
  SELECT 1
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'gstore_resolve_fulfillment_slug'
) AS resolver_exists_pre;

SELECT p.proname,
       pg_get_function_identity_arguments(p.oid) AS args,
       pg_get_function_result(p.oid) AS result_type
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'admin_list_gstore_shipping_summaries',
    'admin_get_gstore_order_shipping_detail'
  )
ORDER BY p.proname;

-- Baseline RPC EXECUTE grants (production may grant anon + authenticated; not changed by Phase 4D).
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

-- Notification/email logic markers in current function bodies (read-only).
SELECT p.proname,
       strpos(pg_get_functiondef(p.oid), 'n.source_id = o.id::text') > 0 AS list_email_source_id_text,
       strpos(pg_get_functiondef(p.oid), 'n.source_id = p_order_id::text') > 0 AS detail_order_source_id_text,
       strpos(pg_get_functiondef(p.oid), 'LIKE v_shipment_id::text || '':%''') > 0 AS detail_shipment_like_branch,
       strpos(pg_get_functiondef(p.oid), 'PERFORM public.require_admin()') > 0 AS require_admin_present
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'admin_list_gstore_shipping_summaries',
    'admin_get_gstore_order_shipping_detail'
  )
ORDER BY p.proname;

-- ORBIT order line counts (business data baseline; migration must not mutate rows).
SELECT product_slug, COUNT(*)::int AS line_count
FROM public.gstore_order_items
WHERE product_slug IN ('new-age-tshirt', 'orbit-tshirt')
GROUP BY product_slug
ORDER BY product_slug;

-- ========== POST-APPLY (after migration) ==========

SELECT EXISTS (
  SELECT 1
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'gstore_resolve_fulfillment_slug'
) AS resolver_exists_post;

SELECT public.gstore_resolve_fulfillment_slug('new-age-tshirt') AS legacy_mapped,
       public.gstore_resolve_fulfillment_slug('orbit-tshirt') AS canonical_unchanged,
       public.gstore_resolve_fulfillment_slug('off-the-map') AS other_unchanged;

SELECT has_function_privilege('public', 'public.gstore_resolve_fulfillment_slug(text)', 'EXECUTE')
  AS public_can_execute_resolver;

SELECT NOT has_function_privilege('authenticated', 'public.gstore_resolve_fulfillment_slug(text)', 'EXECUTE')
  AS resolver_not_granted_authenticated;

-- Admin RPC signatures unchanged.
SELECT p.proname,
       pg_get_function_identity_arguments(p.oid) AS args,
       pg_get_function_result(p.oid) AS result_type
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'admin_list_gstore_shipping_summaries',
    'admin_get_gstore_order_shipping_detail'
  )
ORDER BY p.proname;

-- Admin RPC grants unchanged from pre-apply (record both roles; do not require anon denial).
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

-- Notification/email logic and require_admin preserved; fulfilment join uses resolver.
SELECT p.proname,
       strpos(pg_get_functiondef(p.oid), 'n.source_id = o.id::text') > 0 AS list_email_source_id_text,
       strpos(pg_get_functiondef(p.oid), 'n.source_id = p_order_id::text') > 0 AS detail_order_source_id_text,
       strpos(pg_get_functiondef(p.oid), 'LIKE v_shipment_id::text || '':%''') > 0 AS detail_shipment_like_branch,
       strpos(pg_get_functiondef(p.oid), 'PERFORM public.require_admin()') > 0 AS require_admin_present,
       strpos(pg_get_functiondef(p.oid), 'gstore_resolve_fulfillment_slug') > 0 AS uses_fulfillment_resolver
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'admin_list_gstore_shipping_summaries',
    'admin_get_gstore_order_shipping_detail'
  )
ORDER BY p.proname;

-- Business data unchanged (compare to pre-apply line_count).
SELECT product_slug, COUNT(*)::int AS line_count_post
FROM public.gstore_order_items
WHERE product_slug IN ('new-age-tshirt', 'orbit-tshirt')
GROUP BY product_slug
ORDER BY product_slug;