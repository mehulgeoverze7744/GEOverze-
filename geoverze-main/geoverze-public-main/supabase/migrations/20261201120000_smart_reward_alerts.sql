-- Smart Rewards Alert System: proximity detection, idempotent events, in-app + admin alerts.
-- Canonical balance: user_progression.credits. Canonical reward cost: store_products.credit_price.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Tables
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.reward_proximity_tracking (
  user_id             uuid        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  store_product_id    uuid        NOT NULL REFERENCES public.store_products (id) ON DELETE CASCADE,
  proximity_state     text        NOT NULL
                        CHECK (proximity_state IN ('NOT_NEAR', 'NEAR_REWARD', 'REWARD_UNLOCKED')),
  near_cycle          integer     NOT NULL DEFAULT 0 CHECK (near_cycle >= 0),
  unlock_generation   integer     NOT NULL DEFAULT 0 CHECK (unlock_generation >= 0),
  unlock_notified     boolean     NOT NULL DEFAULT false,
  credit_balance      integer     NOT NULL DEFAULT 0,
  credits_remaining   integer     NOT NULL DEFAULT 0,
  required_credits    integer     NOT NULL,
  updated_at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, store_product_id)
);

CREATE TABLE IF NOT EXISTS public.reward_alert_events (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  store_product_id      uuid        NOT NULL REFERENCES public.store_products (id) ON DELETE CASCADE,
  reward_slug           text        NOT NULL,
  reward_name           text        NOT NULL,
  event_type            text        NOT NULL
                          CHECK (event_type IN ('NEAR_REWARD', 'REWARD_UNLOCKED', 'REWARD_CLAIMED')),
  previous_state        text
                          CHECK (previous_state IS NULL OR previous_state IN ('NOT_NEAR', 'NEAR_REWARD', 'REWARD_UNLOCKED')),
  new_state             text
                          CHECK (new_state IS NULL OR new_state IN ('NOT_NEAR', 'NEAR_REWARD', 'REWARD_UNLOCKED')),
  credit_balance        integer     NOT NULL,
  credits_remaining     integer     NOT NULL,
  required_credits      integer     NOT NULL,
  threshold_cycle       integer     NOT NULL DEFAULT 0,
  delivery_status       text        NOT NULL DEFAULT 'delivered'
                          CHECK (delivery_status IN ('pending', 'delivered', 'skipped')),
  admin_reviewed_at     timestamptz,
  popup_acknowledged_at timestamptz,
  user_notification_id  uuid,
  metadata              jsonb       NOT NULL DEFAULT '{}'::jsonb,
  created_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reward_alert_events_threshold_uniq
    UNIQUE (user_id, store_product_id, event_type, threshold_cycle)
);

CREATE INDEX IF NOT EXISTS reward_alert_events_user_created_idx
  ON public.reward_alert_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reward_alert_events_admin_list_idx
  ON public.reward_alert_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS reward_alert_events_popup_pending_idx
  ON public.reward_alert_events (user_id, event_type, popup_acknowledged_at)
  WHERE event_type = 'REWARD_UNLOCKED' AND popup_acknowledged_at IS NULL;

CREATE TABLE IF NOT EXISTS public.user_app_notifications (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  category          text        NOT NULL DEFAULT 'reward'
                      CHECK (category IN ('reward', 'system', 'commerce')),
  title             text        NOT NULL,
  body              text        NOT NULL,
  link_path         text,
  read_at           timestamptz,
  source_event_id   uuid        REFERENCES public.reward_alert_events (id) ON DELETE SET NULL,
  metadata          jsonb       NOT NULL DEFAULT '{}'::jsonb,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_app_notifications_user_created_idx
  ON public.user_app_notifications (user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS user_app_notifications_source_event_uidx
  ON public.user_app_notifications (source_event_id)
  WHERE source_event_id IS NOT NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. RLS
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.reward_proximity_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_alert_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_app_notifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.reward_proximity_tracking FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.reward_alert_events FROM PUBLIC, anon, authenticated;

GRANT SELECT, UPDATE ON public.user_app_notifications TO authenticated;
GRANT ALL ON public.reward_proximity_tracking TO service_role;
GRANT ALL ON public.reward_alert_events TO service_role;
GRANT ALL ON public.user_app_notifications TO service_role;

DROP POLICY IF EXISTS user_app_notifications_select_own ON public.user_app_notifications;
CREATE POLICY user_app_notifications_select_own
  ON public.user_app_notifications FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS user_app_notifications_update_own ON public.user_app_notifications;
CREATE POLICY user_app_notifications_update_own
  ON public.user_app_notifications FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- No INSERT/DELETE policies for authenticated on notifications or events (server-only).

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Helpers
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.smart_reward_is_eligible_product(p_slug text, p_active boolean, p_credit_price integer, p_fulfillment text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT
    p_active
    AND p_credit_price IS NOT NULL
    AND p_credit_price > 0
    AND lower(coalesce(p_fulfillment, '')) = 'digital'
    AND (
      p_slug = ANY (ARRAY['ps5', 'iphone-duo'])
      OR false
    );
$$;

CREATE OR REPLACE FUNCTION public.reward_proximity_classify(p_balance integer, p_required integer)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_remaining integer;
BEGIN
  IF p_required IS NULL OR p_required <= 0 THEN
    RETURN 'NOT_NEAR';
  END IF;
  v_remaining := p_required - coalesce(p_balance, 0);
  IF v_remaining <= 0 THEN
    RETURN 'REWARD_UNLOCKED';
  ELSIF v_remaining <= 100 THEN
    RETURN 'NEAR_REWARD';
  END IF;
  RETURN 'NOT_NEAR';
END;
$$;

CREATE OR REPLACE FUNCTION public.smart_reward_link_path(p_slug text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT '/geostore/product/' || p_slug;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Evaluation (transaction-safe, idempotent)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.evaluate_smart_reward_alerts(
  p_user_id uuid,
  p_balance integer DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_balance integer;
  v_product record;
  v_prev public.reward_proximity_tracking%ROWTYPE;
  v_new_state text;
  v_old_state text;
  v_near_cycle integer;
  v_unlock_gen integer;
  v_unlock_notified boolean;
  v_event_id uuid;
  v_notif_id uuid;
  v_remaining integer;
  v_title text;
  v_body text;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('smart_reward:' || p_user_id::text));

  SELECT coalesce(p_balance, up.credits, 0)
  INTO v_balance
  FROM public.user_progression up
  WHERE up.user_id = p_user_id;

  IF NOT FOUND THEN
    v_balance := coalesce(p_balance, 0);
  END IF;

  FOR v_product IN
    SELECT sp.id, sp.slug, sp.name, sp.credit_price, sp.active, sp.fulfillment_type
    FROM public.store_products sp
    WHERE public.smart_reward_is_eligible_product(sp.slug, sp.active, sp.credit_price, sp.fulfillment_type)
  LOOP
    v_remaining := v_product.credit_price - v_balance;
    v_new_state := public.reward_proximity_classify(v_balance, v_product.credit_price);

    SELECT * INTO v_prev
    FROM public.reward_proximity_tracking t
  WHERE t.user_id = p_user_id AND t.store_product_id = v_product.id;

    IF NOT FOUND THEN
      v_old_state := 'NOT_NEAR';
      v_near_cycle := 0;
      v_unlock_gen := 0;
      v_unlock_notified := false;
    ELSE
      v_old_state := v_prev.proximity_state;
      v_near_cycle := v_prev.near_cycle;
      v_unlock_gen := v_prev.unlock_generation;
      v_unlock_notified := v_prev.unlock_notified;
    END IF;

    -- NEAR event
    IF v_old_state = 'NOT_NEAR' AND v_new_state = 'NEAR_REWARD' THEN
      v_near_cycle := v_near_cycle + 1;
      v_title := 'You''re Almost There!';
      v_body := format(
        'You''re just %s credits away from unlocking your %s reward. Keep earning credits!',
        greatest(v_remaining, 1),
        v_product.name
      );

      INSERT INTO public.reward_alert_events (
        user_id, store_product_id, reward_slug, reward_name,
        event_type, previous_state, new_state,
        credit_balance, credits_remaining, required_credits,
        threshold_cycle, metadata
      ) VALUES (
        p_user_id, v_product.id, v_product.slug, v_product.name,
        'NEAR_REWARD', v_old_state, v_new_state,
        v_balance, v_remaining, v_product.credit_price,
        v_near_cycle,
        jsonb_build_object('admin_title', 'User Nearing Reward')
      )
      ON CONFLICT ON CONSTRAINT reward_alert_events_threshold_uniq DO NOTHING
      RETURNING id INTO v_event_id;

      IF v_event_id IS NOT NULL THEN
        INSERT INTO public.user_app_notifications (
          user_id, category, title, body, link_path, source_event_id, metadata
        ) VALUES (
          p_user_id, 'reward', v_title, v_body,
          public.smart_reward_link_path(v_product.slug),
          v_event_id,
          jsonb_build_object('event_type', 'NEAR_REWARD', 'reward_slug', v_product.slug)
        )
        ON CONFLICT (source_event_id) WHERE source_event_id IS NOT NULL DO NOTHING
        RETURNING id INTO v_notif_id;

        UPDATE public.reward_alert_events
        SET user_notification_id = v_notif_id
        WHERE id = v_event_id AND user_notification_id IS NULL;
      END IF;
    END IF;

    -- UNLOCK event (skip when already unlocked and notified)
    IF v_new_state = 'REWARD_UNLOCKED' AND v_old_state <> 'REWARD_UNLOCKED' THEN
      v_unlock_gen := v_unlock_gen + 1;
      v_unlock_notified := true;
      v_title := 'Congratulations! Reward Unlocked';
      v_body := format(
        'You have earned enough credits to claim your %s reward. Your next adventure is waiting!',
        v_product.name
      );

      INSERT INTO public.reward_alert_events (
        user_id, store_product_id, reward_slug, reward_name,
        event_type, previous_state, new_state,
        credit_balance, credits_remaining, required_credits,
        threshold_cycle, metadata
      ) VALUES (
        p_user_id, v_product.id, v_product.slug, v_product.name,
        'REWARD_UNLOCKED', v_old_state, v_new_state,
        v_balance, v_remaining, v_product.credit_price,
        v_unlock_gen,
        jsonb_build_object('admin_title', 'Reward Unlocked', 'show_congratulations_popup', true)
      )
      ON CONFLICT ON CONSTRAINT reward_alert_events_threshold_uniq DO NOTHING
      RETURNING id INTO v_event_id;

      IF v_event_id IS NOT NULL THEN
        INSERT INTO public.user_app_notifications (
          user_id, category, title, body, link_path, source_event_id, metadata
        ) VALUES (
          p_user_id, 'reward', v_title, v_body,
          public.smart_reward_link_path(v_product.slug),
          v_event_id,
          jsonb_build_object('event_type', 'REWARD_UNLOCKED', 'reward_slug', v_product.slug)
        )
        ON CONFLICT (source_event_id) WHERE source_event_id IS NOT NULL DO NOTHING
        RETURNING id INTO v_notif_id;

        UPDATE public.reward_alert_events
        SET user_notification_id = v_notif_id
        WHERE id = v_event_id AND user_notification_id IS NULL;
      END IF;
    ELSIF v_new_state <> 'REWARD_UNLOCKED' THEN
      v_unlock_notified := false;
    END IF;

    INSERT INTO public.reward_proximity_tracking (
      user_id, store_product_id, proximity_state, near_cycle, unlock_generation,
      unlock_notified, credit_balance, credits_remaining, required_credits, updated_at
    ) VALUES (
      p_user_id, v_product.id, v_new_state, v_near_cycle, v_unlock_gen,
      v_unlock_notified, v_balance, v_remaining, v_product.credit_price, now()
    )
    ON CONFLICT (user_id, store_product_id) DO UPDATE SET
      proximity_state = EXCLUDED.proximity_state,
      near_cycle = EXCLUDED.near_cycle,
      unlock_generation = EXCLUDED.unlock_generation,
      unlock_notified = EXCLUDED.unlock_notified,
      credit_balance = EXCLUDED.credit_balance,
      credits_remaining = EXCLUDED.credits_remaining,
      required_credits = EXCLUDED.required_credits,
      updated_at = now();
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_smart_reward_alerts(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_smart_reward_alerts(uuid, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.trg_user_progression_smart_reward_alerts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.credits IS DISTINCT FROM OLD.credits THEN
    PERFORM public.evaluate_smart_reward_alerts(NEW.user_id, NEW.credits);
  ELSIF TG_OP = 'INSERT' THEN
    PERFORM public.evaluate_smart_reward_alerts(NEW.user_id, NEW.credits);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_progression_smart_reward_alerts ON public.user_progression;
CREATE TRIGGER user_progression_smart_reward_alerts
  AFTER INSERT OR UPDATE OF credits ON public.user_progression
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_user_progression_smart_reward_alerts();

-- Claim / entitlement hook
CREATE OR REPLACE FUNCTION public.record_reward_claimed_alert(
  p_user_id uuid,
  p_product_id uuid,
  p_product_slug text,
  p_product_name text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_balance integer;
  v_required integer;
  v_event_id uuid;
  v_threshold integer;
BEGIN
  IF NOT public.smart_reward_is_eligible_product(
    p_product_slug, true,
    (SELECT credit_price FROM public.store_products WHERE id = p_product_id),
    (SELECT fulfillment_type FROM public.store_products WHERE id = p_product_id)
  ) THEN
    RETURN;
  END IF;

  SELECT coalesce(up.credits, 0) INTO v_balance
  FROM public.user_progression up WHERE up.user_id = p_user_id;

  SELECT credit_price INTO v_required FROM public.store_products WHERE id = p_product_id;
  v_threshold := extract(epoch from now())::integer;

  INSERT INTO public.reward_alert_events (
    user_id, store_product_id, reward_slug, reward_name,
    event_type, previous_state, new_state,
    credit_balance, credits_remaining, required_credits,
    threshold_cycle, metadata
  ) VALUES (
    p_user_id, p_product_id, p_product_slug, coalesce(p_product_name, p_product_slug),
    'REWARD_CLAIMED', 'REWARD_UNLOCKED', NULL,
    coalesce(v_balance, 0), coalesce(v_required, 0) - coalesce(v_balance, 0), coalesce(v_required, 0),
    v_threshold,
    jsonb_build_object('admin_title', 'Reward Claimed')
  )
  ON CONFLICT ON CONSTRAINT reward_alert_events_threshold_uniq DO NOTHING
  RETURNING id INTO v_event_id;

  IF v_event_id IS NOT NULL THEN
    UPDATE public.reward_proximity_tracking
    SET unlock_notified = false, updated_at = now()
    WHERE user_id = p_user_id AND store_product_id = p_product_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.record_reward_claimed_alert(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_reward_claimed_alert(uuid, uuid, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.trg_user_entitlements_smart_reward_claimed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_name text;
  v_active boolean;
  v_price integer;
  v_fulfillment text;
BEGIN
  SELECT name, active, credit_price, fulfillment_type
  INTO v_name, v_active, v_price, v_fulfillment
  FROM public.store_products
  WHERE id = NEW.product_id OR slug = NEW.product_slug
  LIMIT 1;

  IF public.smart_reward_is_eligible_product(NEW.product_slug, coalesce(v_active, false), v_price, v_fulfillment) THEN
    PERFORM public.record_reward_claimed_alert(NEW.user_id, NEW.product_id, NEW.product_slug, coalesce(v_name, NEW.product_slug));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_entitlements_smart_reward_claimed ON public.user_entitlements;
CREATE TRIGGER user_entitlements_smart_reward_claimed
  AFTER INSERT ON public.user_entitlements
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_user_entitlements_smart_reward_claimed();

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. User RPCs
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.list_user_app_notifications(p_limit integer DEFAULT 50)
RETURNS SETOF public.user_app_notifications
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  SELECT n.*
  FROM public.user_app_notifications n
  WHERE n.user_id = (SELECT auth.uid())
  ORDER BY n.created_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 50), 200));
$$;

GRANT EXECUTE ON FUNCTION public.list_user_app_notifications(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_user_app_notification_read(p_notification_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.user_app_notifications
  SET read_at = coalesce(read_at, now())
  WHERE id = p_notification_id AND user_id = (SELECT auth.uid());
  RETURN FOUND;
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_user_app_notification_read(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.list_pending_reward_unlock_popups(p_limit integer DEFAULT 10)
RETURNS TABLE (
  event_id uuid,
  reward_slug text,
  reward_name text,
  required_credits integer,
  credit_balance integer,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    e.id,
    e.reward_slug,
    e.reward_name,
    e.required_credits,
    e.credit_balance,
    e.created_at
  FROM public.reward_alert_events e
  INNER JOIN public.store_products sp ON sp.id = e.store_product_id AND sp.active
  WHERE e.user_id = (SELECT auth.uid())
    AND (SELECT auth.uid()) IS NOT NULL
    AND e.event_type = 'REWARD_UNLOCKED'
    AND e.popup_acknowledged_at IS NULL
  ORDER BY e.created_at ASC
  LIMIT greatest(1, least(coalesce(p_limit, 10), 20));
$$;

REVOKE ALL ON FUNCTION public.list_pending_reward_unlock_popups(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_pending_reward_unlock_popups(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.acknowledge_reward_unlock_popup(p_event_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RETURN false;
  END IF;
  UPDATE public.reward_alert_events
  SET popup_acknowledged_at = now()
  WHERE id = p_event_id
    AND user_id = (SELECT auth.uid())
    AND event_type = 'REWARD_UNLOCKED';
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.acknowledge_reward_unlock_popup(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acknowledge_reward_unlock_popup(uuid) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Admin RPCs
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.admin_smart_reward_alerts_summary(
  _from timestamptz DEFAULT NULL,
  _to timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  range_from timestamptz := coalesce(_from, now() - interval '30 days');
  range_to timestamptz := coalesce(_to, now());
BEGIN
  PERFORM public.require_admin();
  IF range_to <= range_from THEN
    range_to := range_from + interval '1 day';
  END IF;

  RETURN jsonb_build_object(
    'users_nearing_rewards', (
      SELECT count(DISTINCT user_id)
      FROM public.reward_alert_events
      WHERE event_type = 'NEAR_REWARD'
        AND created_at >= range_from AND created_at < range_to
    ),
    'rewards_unlocked', (
      SELECT count(*)
      FROM public.reward_alert_events
      WHERE event_type = 'REWARD_UNLOCKED'
        AND created_at >= range_from AND created_at < range_to
    ),
    'rewards_claimed', (
      SELECT count(*)
      FROM public.reward_alert_events
      WHERE event_type = 'REWARD_CLAIMED'
        AND created_at >= range_from AND created_at < range_to
    ),
    'total_active_alerts', (
      SELECT count(*)
      FROM public.reward_proximity_tracking
      WHERE proximity_state IN ('NEAR_REWARD', 'REWARD_UNLOCKED')
    ),
    'range_from', range_from,
    'range_to', range_to
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_smart_reward_alerts_summary(timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_smart_reward_alerts_summary(timestamptz, timestamptz) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_smart_reward_alerts(
  _from timestamptz DEFAULT NULL,
  _to timestamptz DEFAULT NULL,
  _status text DEFAULT NULL,
  _reward_slug text DEFAULT NULL,
  _user_query text DEFAULT NULL,
  _limit integer DEFAULT 100
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  range_from timestamptz := coalesce(_from, now() - interval '30 days');
  range_to timestamptz := coalesce(_to, now());
  lim integer := greatest(1, least(coalesce(_limit, 100), 500));
BEGIN
  PERFORM public.require_admin();
  IF range_to <= range_from THEN
    range_to := range_from + interval '1 day';
  END IF;

  RETURN coalesce((
    SELECT jsonb_agg(row_to_json(s.*) ORDER BY s.created_at DESC)
    FROM (
      SELECT
        e.id,
        e.user_id,
        p.email,
        coalesce(p.display_name, p.username, 'User') AS user_name,
        e.store_product_id AS reward_id,
        e.reward_slug,
        e.reward_name,
        e.required_credits,
        e.credit_balance AS current_credits,
        e.credits_remaining,
        CASE e.event_type
          WHEN 'NEAR_REWARD' THEN 'NEAR REWARD'
          WHEN 'REWARD_UNLOCKED' THEN 'UNLOCKED'
          WHEN 'REWARD_CLAIMED' THEN 'CLAIMED'
        END AS status,
        e.event_type,
        e.admin_reviewed_at IS NOT NULL AS reviewed,
        e.created_at
      FROM public.reward_alert_events e
      LEFT JOIN public.profiles p ON p.id = e.user_id
      WHERE e.created_at >= range_from AND e.created_at < range_to
        AND (_status IS NULL OR e.event_type = upper(replace(_status, ' ', '_')))
        AND (_reward_slug IS NULL OR e.reward_slug = _reward_slug)
        AND (
          _user_query IS NULL OR _user_query = ''
          OR p.email ILIKE '%' || _user_query || '%'
          OR coalesce(p.username, '') ILIKE '%' || _user_query || '%'
          OR coalesce(p.display_name, '') ILIKE '%' || _user_query || '%'
          OR e.user_id::text = _user_query
        )
      ORDER BY e.created_at DESC
      LIMIT lim
    ) s
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_smart_reward_alerts(timestamptz, timestamptz, text, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_smart_reward_alerts(timestamptz, timestamptz, text, text, text, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_mark_smart_reward_alert_reviewed(p_event_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  PERFORM public.require_admin();
  UPDATE public.reward_alert_events
  SET admin_reviewed_at = now(),
      metadata = metadata || jsonb_build_object('reviewed_by_admin', true)
  WHERE id = p_event_id;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mark_smart_reward_alert_reviewed(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mark_smart_reward_alert_reviewed(uuid) TO authenticated;

COMMENT ON TABLE public.reward_alert_events IS
  'Idempotent smart reward proximity/unlock/claim events. Drives admin alerts and user notifications.';
COMMENT ON TABLE public.user_app_notifications IS
  'Persistent in-app notifications for authenticated users (rewards, system).';

-- Realtime (enable on hosted Supabase after migration):
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.user_app_notifications';
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.reward_alert_events';
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;