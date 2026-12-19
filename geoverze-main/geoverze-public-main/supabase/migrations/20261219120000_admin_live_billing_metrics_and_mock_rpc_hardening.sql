-- Admin membership revenue: exclude sandbox/mock billing_payments.
-- Harden mock billing RPCs: authenticated users only (not anon).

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
    'store_products', (SELECT count(*) FROM public.store_products),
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

CREATE OR REPLACE FUNCTION public.admin_growth_series_for_range(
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
  range_from timestamptz := coalesce(_from, now() - interval '12 weeks');
  range_to timestamptz := coalesce(_to, now());
  span interval;
BEGIN
  PERFORM public.require_admin();
  IF range_to <= range_from THEN
    range_to := range_from + interval '1 day';
  END IF;
  span := range_to - range_from;

  RETURN jsonb_build_object(
    'users_by_week', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('week', week, 'count', count) ORDER BY week), '[]'::jsonb)
      FROM (
        SELECT date_trunc('week', created_at)::date AS week, count(*)::int AS count
        FROM public.profiles
        WHERE created_at >= range_from AND created_at < range_to
        GROUP BY 1
      ) s
    ),
    'attempts_by_day', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('day', day, 'count', count) ORDER BY day), '[]'::jsonb)
      FROM (
        SELECT completed_at::date AS day, count(*)::int AS count
        FROM public.quiz_attempts
        WHERE completed_at >= range_from AND completed_at < range_to
        GROUP BY 1
      ) s
    ),
    'gstore_revenue_by_week', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('week', week, 'minor', minor) ORDER BY week), '[]'::jsonb)
      FROM (
        SELECT date_trunc('week', created_at)::date AS week, coalesce(sum(amount_minor), 0)::bigint AS minor
        FROM public.gstore_payments
        WHERE status = 'paid'
          AND coalesce(is_mock, false) = false
          AND created_at >= range_from
          AND created_at < range_to
        GROUP BY 1
      ) s
    ),
    'billing_revenue_by_week', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('week', week, 'minor', minor) ORDER BY week), '[]'::jsonb)
      FROM (
        SELECT date_trunc('week', bp.created_at)::date AS week, coalesce(sum(bp.charge_amount_minor), 0)::bigint AS minor
        FROM public.billing_payments bp
        WHERE bp.status = 'succeeded'
          AND bp.provider <> 'mock'
          AND bp.payment_environment = 'production'
          AND bp.created_at >= range_from
          AND bp.created_at < range_to
        GROUP BY 1
      ) s
    ),
    'bucket', CASE WHEN span <= interval '14 days' THEN 'day' ELSE 'week' END
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.begin_mock_subscription(text, text, bigint, bigint, bigint, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.confirm_mock_subscription(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.cancel_mock_subscription(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.begin_mock_upgrade(text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.confirm_mock_upgrade(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.reactivate_mock_subscription(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.schedule_cancel_mock_subscription(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.begin_mock_subscription(text, text, bigint, bigint, bigint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_mock_subscription(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_mock_subscription(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.begin_mock_upgrade(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_mock_upgrade(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reactivate_mock_subscription(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.schedule_cancel_mock_subscription(uuid) TO authenticated;