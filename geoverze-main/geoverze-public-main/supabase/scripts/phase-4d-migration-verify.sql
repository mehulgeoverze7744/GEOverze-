-- Phase 4D migration verification (READ-ONLY). Do not run against production without approval.
-- Migration: 20261220140000_admin_gstore_fulfillment_slug_resolve.sql
-- (Identical to geoverze-admin/geoverze-continuation-main/supabase/scripts/phase-4d-migration-verify.sql)

-- ========== PRE-APPLY (baseline) ==========

SELECT EXISTS (
  SELECT 1
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'gstore_resolve_fulfillment_slug'
) AS resolver_exists_pre;

SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'admin_list_gstore_shipping_summaries',
    'admin_get_gstore_order_shipping_detail'
  )
ORDER BY p.proname;

SELECT product_slug, COUNT(*)::int AS line_count
FROM public.gstore_order_items
WHERE product_slug IN ('new-age-tshirt', 'orbit-tshirt')
GROUP BY product_slug
ORDER BY product_slug;

-- ========== POST-APPLY (after migration) ==========

SELECT public.gstore_resolve_fulfillment_slug('new-age-tshirt') AS legacy_mapped,
       public.gstore_resolve_fulfillment_slug('orbit-tshirt') AS canonical_unchanged,
       public.gstore_resolve_fulfillment_slug('off-the-map') AS other_unchanged;

SELECT has_function_privilege('public', 'public.gstore_resolve_fulfillment_slug(text)', 'EXECUTE')
  AS public_can_execute_resolver;

SELECT has_function_privilege('authenticated', 'public.gstore_resolve_fulfillment_slug(text)', 'EXECUTE')
  AS authenticated_can_execute_resolver;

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