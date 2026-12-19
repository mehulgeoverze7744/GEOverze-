-- Production begin_razorpay_subscription calls this guard; it was missing on Geoverze Production.
-- Allows new checkout when prior attempts are cancelled/failed; blocks only entitled actives
-- and genuinely unresolved pending payments (latest billing not terminal).

CREATE OR REPLACE FUNCTION public.assert_new_membership_allowed()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_row RECORD;
  v_latest_pay TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT id, plan_tier, status
  INTO v_row
  FROM public.user_subscriptions
  WHERE user_id = v_user_id
    AND status IN ('active', 'trialing')
    AND (current_period_end IS NULL OR current_period_end > NOW())
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION
      'An active % membership already exists. Use the upgrade checkout or billing dashboard.',
      v_row.plan_tier
      USING ERRCODE = 'P0012';
  END IF;

  SELECT us.id, us.status
  INTO v_row
  FROM public.user_subscriptions us
  WHERE us.user_id = v_user_id
    AND us.status IN ('pending', 'incomplete')
  ORDER BY us.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    SELECT bp.status INTO v_latest_pay
    FROM public.billing_payments bp
    WHERE bp.subscription_id = v_row.id
      AND bp.user_id = v_user_id
    ORDER BY bp.created_at DESC
    LIMIT 1;

    IF v_latest_pay IS NULL OR v_latest_pay NOT IN ('failed', 'cancelled', 'refunded') THEN
      RAISE EXCEPTION
        'A membership payment is still processing. You will not be charged again until it is resolved.'
        USING ERRCODE = 'P0013';
    END IF;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.assert_new_membership_allowed() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assert_new_membership_allowed() TO authenticated;
GRANT EXECUTE ON FUNCTION public.assert_new_membership_allowed() TO service_role;