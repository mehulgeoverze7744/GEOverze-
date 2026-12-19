-- Authoritative checkout eligibility for the authenticated user (auth.uid()).

CREATE OR REPLACE FUNCTION public.evaluate_membership_checkout_eligibility(
  p_target_tier text,
  p_target_interval text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sub public.user_subscriptions%ROWTYPE;
  v_tier_rank int;
  v_target_rank int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_sub
  FROM public.user_subscriptions us
  WHERE us.user_id = v_uid
    AND us.status IN ('active', 'trialing', 'past_due', 'pending', 'incomplete')
  ORDER BY
    CASE
      WHEN us.status IN ('active', 'trialing')
           AND (us.current_period_end IS NULL OR us.current_period_end > now()) THEN 0
      WHEN us.status IN ('pending', 'incomplete') THEN 1
      WHEN us.status = 'past_due' THEN 2
      ELSE 3
    END,
    us.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('action', 'create', 'subscription_id', null, 'plan_tier', null);
  END IF;

  IF v_sub.status IN ('pending', 'incomplete') THEN
    RETURN jsonb_build_object(
      'action', 'resume_pending',
      'subscription_id', v_sub.id,
      'plan_tier', v_sub.plan_tier,
      'status', v_sub.status
    );
  END IF;

  IF v_sub.status = 'past_due' THEN
    RETURN jsonb_build_object('action', 'create', 'subscription_id', v_sub.id, 'plan_tier', v_sub.plan_tier);
  END IF;

  IF v_sub.status IN ('active', 'trialing')
     AND (v_sub.current_period_end IS NULL OR v_sub.current_period_end > now()) THEN
    v_tier_rank := CASE v_sub.plan_tier WHEN 'basic' THEN 1 WHEN 'pro' THEN 2 WHEN 'advance' THEN 3 ELSE 0 END;
    v_target_rank := CASE p_target_tier WHEN 'basic' THEN 1 WHEN 'pro' THEN 2 WHEN 'advance' THEN 3 ELSE 0 END;

    IF v_target_rank > v_tier_rank
       AND v_sub.billing_interval = p_target_interval THEN
      RETURN jsonb_build_object(
        'action', 'upgrade',
        'subscription_id', v_sub.id,
        'plan_tier', v_sub.plan_tier,
        'status', v_sub.status
      );
    END IF;

    RETURN jsonb_build_object(
      'action', 'already_active',
      'subscription_id', v_sub.id,
      'plan_tier', v_sub.plan_tier,
      'status', v_sub.status
    );
  END IF;

  RETURN jsonb_build_object('action', 'create', 'subscription_id', null, 'plan_tier', null);
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_membership_checkout_eligibility(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.evaluate_membership_checkout_eligibility(text, text) TO authenticated;