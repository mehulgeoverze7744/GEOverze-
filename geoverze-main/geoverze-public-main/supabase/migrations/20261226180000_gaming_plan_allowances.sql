-- GVRZE official gaming plan allowances (calendar month).
-- Explorer: 2 PvP + 2 MP, solo unlimited/free.
-- Basic: 30 PvP + 30 MP, solo unlimited/free.
-- Pro / Advance: unlimited PvP + MP, solo unlimited/free.

UPDATE public.subscription_plans
SET
  monthly_quiz_limit = NULL,
  solo_quiz_limit = NULL,
  pvp_limit = 2,
  multiplayer_limit = 2
WHERE tier = 'explorer';

UPDATE public.subscription_plans
SET
  monthly_quiz_limit = NULL,
  solo_quiz_limit = NULL,
  pvp_limit = 30,
  multiplayer_limit = 30
WHERE tier = 'basic';

UPDATE public.subscription_plans
SET
  monthly_quiz_limit = NULL,
  solo_quiz_limit = NULL,
  pvp_limit = NULL,
  multiplayer_limit = NULL
WHERE tier IN ('pro', 'advance');

-- Solo / practice never consume monthly competitive quotas or total caps.
CREATE OR REPLACE FUNCTION public.assert_quiz_quota_available(_user_id uuid, _mode text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tier text;
  v_plan public.subscription_plans%ROWTYPE;
  v_mode text := public.normalize_quiz_quota_mode(_mode);
  v_period date := public.membership_calendar_month_start();
  v_usage public.membership_quiz_usage%ROWTYPE;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF v_mode IS NULL THEN
    RAISE EXCEPTION 'Invalid quiz mode: %', _mode;
  END IF;

  IF v_mode IN ('solo', 'practice') THEN
    RETURN;
  END IF;

  v_tier := public.resolve_user_subscription_tier(_user_id);
  SELECT * INTO v_plan FROM public.subscription_plans WHERE tier = v_tier;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Plan tier not found: %', v_tier;
  END IF;

  SELECT * INTO v_usage
  FROM public.membership_quiz_usage
  WHERE user_id = _user_id AND period_start = v_period;

  IF v_mode = 'pvp'
     AND v_plan.pvp_limit IS NOT NULL
     AND coalesce(v_usage.pvp_count, 0) >= v_plan.pvp_limit THEN
    RAISE EXCEPTION 'QUOTA_EXCEEDED:pvp'
      USING HINT = 'Upgrade for more PvP duels this month.';
  END IF;

  IF v_mode = 'multiplayer'
     AND v_plan.multiplayer_limit IS NOT NULL
     AND coalesce(v_usage.multiplayer_count, 0) >= v_plan.multiplayer_limit THEN
    RAISE EXCEPTION 'QUOTA_EXCEEDED:multiplayer'
      USING HINT = 'Upgrade for more multiplayer rooms this month.';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_quiz_quota(
  _user_id uuid,
  _mode text,
  _attempt_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_mode text := public.normalize_quiz_quota_mode(_mode);
  v_period date := public.membership_calendar_month_start();
  v_inserted integer := 0;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF _attempt_id IS NULL THEN
    RAISE EXCEPTION 'attempt_id is required';
  END IF;
  IF v_mode IS NULL THEN
    RAISE EXCEPTION 'Invalid quiz mode: %', _mode;
  END IF;

  IF v_mode IN ('solo', 'practice') THEN
    RETURN public.membership_quiz_usage_snapshot(_user_id);
  END IF;

  INSERT INTO public.membership_quiz_attempt_usage (attempt_id, user_id, mode, period_start)
  VALUES (_attempt_id, _user_id, v_mode, v_period)
  ON CONFLICT (attempt_id) DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  IF v_inserted = 0 THEN
    RETURN public.membership_quiz_usage_snapshot(_user_id);
  END IF;

  INSERT INTO public.membership_quiz_usage (user_id, period_start)
  VALUES (_user_id, v_period)
  ON CONFLICT (user_id, period_start) DO NOTHING;

  PERFORM 1
  FROM public.membership_quiz_usage
  WHERE user_id = _user_id AND period_start = v_period
  FOR UPDATE;

  PERFORM public.assert_quiz_quota_available(_user_id, v_mode);

  UPDATE public.membership_quiz_usage
  SET
    pvp_count = pvp_count + CASE WHEN v_mode = 'pvp' THEN 1 ELSE 0 END,
    multiplayer_count = multiplayer_count + CASE WHEN v_mode = 'multiplayer' THEN 1 ELSE 0 END,
  updated_at = now()
  WHERE user_id = _user_id AND period_start = v_period;

  RETURN public.membership_quiz_usage_snapshot(_user_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_remaining_quizzes()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_snap jsonb;
  v_plan public.subscription_plans%ROWTYPE;
  v_tier text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  v_tier := public.resolve_user_subscription_tier(v_uid);
  SELECT * INTO v_plan FROM public.subscription_plans WHERE tier = v_tier;
  v_snap := public.membership_quiz_usage_snapshot(v_uid);
  RETURN jsonb_build_object(
    'period_start', v_snap->>'period_start',
    'solo_remaining', NULL,
    'pvp_remaining', CASE
      WHEN v_plan.pvp_limit IS NULL THEN NULL
      ELSE greatest(v_plan.pvp_limit - coalesce((v_snap->>'pvp_count')::int, 0), 0)
    END,
    'multiplayer_remaining', CASE
      WHEN v_plan.multiplayer_limit IS NULL THEN NULL
      ELSE greatest(v_plan.multiplayer_limit - coalesce((v_snap->>'multiplayer_count')::int, 0), 0)
    END,
    'monthly_remaining', NULL,
    'unlimited', (v_plan.pvp_limit IS NULL AND v_plan.multiplayer_limit IS NULL)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_consume_quiz_quota_on_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.quiz_user_can_access_quiz(NEW.quiz_id, NEW.user_id) THEN
    RAISE EXCEPTION 'QUIZ_LOCKED:pro'
      USING HINT = 'This atlas or question pack requires Pro.';
  END IF;
  IF lower(coalesce(NEW.mode, '')) IN ('solo', 'practice') THEN
    RETURN NEW;
  END IF;
  PERFORM public.consume_quiz_quota(NEW.user_id, NEW.mode, NEW.attempt_id);
  RETURN NEW;
END;
$$;