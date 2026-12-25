-- Retired Gstore catalogue slugs (shared with storefront obsoleteCatalogSlugs + core retired).
-- Soft-deactivates legacy store_products rows; admin dashboard counts legitimate catalogue only.

CREATE OR REPLACE FUNCTION public.gstore_retired_catalog_slugs()
RETURNS text[]
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = public
AS $$
  SELECT ARRAY[
    'flag-sticker-pack',
    'continent-sticker-set',
    'midnight-black-tshirt',
    'vintage-expedition-sticker-collection',
    'the-explorers-trail',
    'beyond-the-horizon',
    'the-atlas-archive',
    'the-cartographers-collection',
    'theme-deep-space',
    'theme-sandstone',
    'avatar-navigator',
    'avatar-astronomer',
    'capitals-mastery-pack',
    'flags-of-the-world-pack',
    'rivers-and-lakes-pack',
    'mountains-and-peaks-pack',
    'world-heritage-pack',
    'europe-learning-path',
    'africa-learning-path',
    'asia-learning-path',
    'japan-collection',
    'brazil-collection',
    'india-collection',
    'norway-collection',
    'climate-zones-theme',
    'borders-and-enclaves-theme',
    'time-zones-theme',
    'geoverze-atlas-pdf',
    'teacher-worksheet-bundle',
    'country-dataset-csv',
    'frame-bronze-meridian',
    'frame-obsidian-edge',
    'new-age-tshirt',
    'tshirt-know-the-capital',
    'meridian-tee',
    'continents-tee',
    'latitude-longitude-tee',
    'country-silhouette-tee',
    'hoodie-every-point-has-a-story',
    'atlas-hoodie',
    'expedition-hoodie',
    'born-to-roam-hoodie'
  ]::text[];
$$;

COMMENT ON FUNCTION public.gstore_retired_catalog_slugs() IS
  'Slugs removed from the live Gstore + admin catalogue (rows retained for orders/entitlements).';

REVOKE ALL ON FUNCTION public.gstore_retired_catalog_slugs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gstore_retired_catalog_slugs() TO authenticated, service_role;

BEGIN;

CREATE TABLE IF NOT EXISTS public._backup_store_products_retired_202612252000 AS
SELECT * FROM public.store_products WHERE false;

INSERT INTO public._backup_store_products_retired_202612252000
SELECT sp.*
FROM public.store_products sp
WHERE sp.slug = ANY (public.gstore_retired_catalog_slugs())
  AND sp.active = true;

UPDATE public.store_products
SET active = false, updated_at = NOW()
WHERE slug = ANY (public.gstore_retired_catalog_slugs())
  AND active = true;

COMMIT;

CREATE OR REPLACE FUNCTION public.admin_dashboard_metrics_for_range(
  _from timestamptz,
  _to timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  result jsonb;
  range_from timestamptz := coalesce(_from, now() - interval '30 days');
  range_to timestamptz := coalesce(_to, now());
BEGIN
  PERFORM public.require_admin();
  IF range_to <= range_from THEN
    range_to := range_from + interval '1 day';
  END IF;

  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM public.profiles),
    'active_users', (SELECT count(*) FROM public.profiles WHERE status = 'active'),
    'suspended_users', (SELECT count(*) FROM public.profiles WHERE status = 'suspended'),
    'explorer_users', (
      SELECT count(*) FROM public.profiles p
      WHERE public.resolve_user_subscription_tier(p.id) = 'explorer'
    ),
    'dau', (
      SELECT count(DISTINCT user_id)
      FROM public.quiz_attempts
      WHERE completed_at >= range_from AND completed_at < range_to
    ),
    'mau', (
      SELECT count(DISTINCT user_id)
      FROM public.quiz_attempts
      WHERE completed_at >= (range_to - interval '30 days') AND completed_at < range_to
    ),
    'new_users_7d', (
      SELECT count(*)
      FROM public.profiles
      WHERE created_at >= range_from AND created_at < range_to
    ),
    'new_users', (
      SELECT count(*)
      FROM public.profiles
      WHERE created_at >= range_from AND created_at < range_to
    ),
    'creators', (SELECT count(DISTINCT user_id) FROM public.user_roles WHERE role = 'creator'),
    'library_creators', (SELECT count(*) FROM public.library_creators),
    'unverified_library_creators', (SELECT count(*) FROM public.library_creators WHERE verified = false),
    'published_quizzes', (SELECT count(*) FROM public.quizzes WHERE is_published),
    'total_quizzes', (SELECT count(*) FROM public.quizzes),
    'question_bank', (SELECT count(*) FROM public.quiz_questions),
    'library_resources', (SELECT count(*) FROM public.library_resources),
    'published_library_resources', (SELECT count(*) FROM public.library_resources WHERE status = 'published'),
    'store_products', (
      SELECT count(*)
      FROM public.store_products sp
      WHERE NOT (sp.slug = ANY (public.gstore_retired_catalog_slugs()))
    ),
    'gstore_orders', (SELECT count(*) FROM public.gstore_orders),
    'gstore_orders_30d', (
      SELECT count(*)
      FROM public.gstore_orders
      WHERE created_at >= range_from AND created_at < range_to
    ),
    'credit_orders', (SELECT count(*) FROM public.store_orders),
    'gstore_revenue_minor_30d', (
      SELECT coalesce(sum(amount_minor), 0)
      FROM public.gstore_payments
      WHERE status = 'paid'
        AND coalesce(is_mock, false) = false
        AND created_at >= range_from
        AND created_at < range_to
    ),
    'billing_revenue_minor_30d', (
      SELECT coalesce(sum(charge_amount_minor), 0)
      FROM public.billing_payments bp
      WHERE bp.status = 'succeeded'
        AND bp.provider <> 'mock'
        AND bp.payment_environment = 'production'
        AND bp.created_at >= range_from
        AND bp.created_at < range_to
    ),
    'gstore_paid_count', (
      SELECT count(*) FROM public.gstore_payments
      WHERE status = 'paid' AND coalesce(is_mock, false) = false
        AND created_at >= range_from AND created_at < range_to
    ),
    'gstore_failed_count', (
      SELECT count(*) FROM public.gstore_payments
      WHERE status IN ('failed', 'cancelled')
        AND created_at >= range_from AND created_at < range_to
    ),
    'gstore_pending_count', (
      SELECT count(*) FROM public.gstore_payments
      WHERE status IN ('created', 'pending', 'authorized')
        AND created_at >= range_from AND created_at < range_to
    ),
    'gstore_refunded_count', (
      SELECT count(*) FROM public.gstore_payments
      WHERE status = 'refunded'
        AND created_at >= range_from AND created_at < range_to
    ),
    'billing_succeeded_count', (
      SELECT count(*) FROM public.billing_payments bp
      WHERE bp.status = 'succeeded'
        AND bp.provider <> 'mock'
        AND bp.payment_environment = 'production'
        AND bp.created_at >= range_from AND bp.created_at < range_to
    ),
    'billing_failed_count', (
      SELECT count(*) FROM public.billing_payments bp
      WHERE bp.status IN ('failed', 'cancelled')
        AND bp.provider <> 'mock'
        AND bp.created_at >= range_from AND bp.created_at < range_to
    ),
    'credits_issued', (
      SELECT coalesce(sum(amount), 0)
      FROM public.credit_ledger_entries
      WHERE amount > 0 AND created_at >= range_from AND created_at < range_to
    ),
    'credits_redeemed', (
      SELECT coalesce(sum(abs(amount)), 0)
      FROM public.credit_ledger_entries
      WHERE amount < 0 AND created_at >= range_from AND created_at < range_to
    ),
    'credits_in_circulation', (
      SELECT coalesce(sum(credits), 0) FROM public.user_progression
    ),
    'open_reports', (SELECT count(*) FROM public.content_reports WHERE status IN ('open', 'pending')),
    'open_tickets', (SELECT count(*) FROM public.support_tickets WHERE status IN ('open', 'pending')),
    'active_subscriptions', (
      SELECT count(*) FROM public.user_subscriptions us
      WHERE us.status IN ('active', 'trialing')
        AND (us.current_period_end IS NULL OR us.current_period_end > now())
        AND us.provider_name <> 'mock'
        AND coalesce((us.metadata->>'is_mock')::boolean, false) = false
    ),
    'billing_payments', (SELECT count(*) FROM public.billing_payments),
    'gstore_payments', (SELECT count(*) FROM public.gstore_payments),
    'reward_claims', (SELECT count(*) FROM public.user_entitlements),
    'quiz_attempts_7d', (
      SELECT count(*)
      FROM public.quiz_attempts
      WHERE completed_at >= range_from AND completed_at < range_to
    ),
    'range_from', range_from,
    'range_to', range_to
  ) INTO result;
  RETURN result;
END;
$$;