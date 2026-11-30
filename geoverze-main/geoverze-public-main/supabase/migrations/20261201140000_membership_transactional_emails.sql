-- Membership transactional email outbox: extend commerce_notifications (do not
-- create a second email system) and add admin RPCs. Amounts and plan details
-- always come from verified subscription/payment rows, never from the client.

-- source_id is used as a deterministic business-event key (payment ids are not UUIDs).
ALTER TABLE public.commerce_notifications
  ALTER COLUMN source_id TYPE text USING source_id::text;

ALTER TABLE public.commerce_notifications
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subscription_id uuid REFERENCES public.user_subscriptions (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payment_id text,
  ADD COLUMN IF NOT EXISTS recipient_email text,
  ADD COLUMN IF NOT EXISTS template_type text,
  ADD COLUMN IF NOT EXISTS provider_email_id text,
  ADD COLUMN IF NOT EXISTS last_error text,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.commerce_notifications
  DROP CONSTRAINT IF EXISTS commerce_notifications_kind_check;

ALTER TABLE public.commerce_notifications
  ADD CONSTRAINT commerce_notifications_kind_check
  CHECK (kind IN (
    'gstore_order',
    'subscription',
    'gstore_shipment_created',
    'gstore_shipment_picked_up',
    'gstore_shipment_in_transit',
    'gstore_shipment_out_for_delivery',
    'gstore_shipment_delivered',
    'gstore_shipment_exception',
    'gstore_order_cancelled',
    'gstore_order_refunded',
    'membership_activation',
    'membership_renewal',
    'membership_upgrade',
    'membership_payment_failed',
    'membership_cancelled'
  ));

ALTER TABLE public.commerce_notifications
  DROP CONSTRAINT IF EXISTS commerce_notifications_status_check;

ALTER TABLE public.commerce_notifications
  ADD CONSTRAINT commerce_notifications_status_check
  CHECK (status IN ('pending', 'sent', 'skipped', 'failed', 'delivered', 'bounced'));

CREATE INDEX IF NOT EXISTS commerce_notifications_user_created_idx
  ON public.commerce_notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS commerce_notifications_subscription_idx
  ON public.commerce_notifications (subscription_id, created_at DESC);

CREATE INDEX IF NOT EXISTS commerce_notifications_status_idx
  ON public.commerce_notifications (status, created_at DESC);

CREATE INDEX IF NOT EXISTS commerce_notifications_provider_email_idx
  ON public.commerce_notifications (provider_email_id)
  WHERE provider_email_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS commerce_notifications_provider_message_idx
  ON public.commerce_notifications (provider_message_id)
  WHERE provider_message_id IS NOT NULL;

COMMENT ON COLUMN public.commerce_notifications.template_type IS
  'Membership/Gstore template key used when rendering the Resend payload.';
COMMENT ON COLUMN public.commerce_notifications.provider_email_id IS
  'Resend email id mirrored from provider_message_id for membership delivery tracking.';
COMMENT ON COLUMN public.commerce_notifications.last_error IS
  'Latest delivery error; distinct from skipped reasons stored on error for older rows.';

ALTER TABLE public.user_subscriptions
  ADD COLUMN IF NOT EXISTS next_billing_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_provider_payment_id text;

UPDATE public.user_subscriptions
SET next_billing_at = current_period_end
WHERE next_billing_at IS NULL
  AND current_period_end IS NOT NULL;

COMMENT ON COLUMN public.user_subscriptions.next_billing_at IS
  'Expected next charge date; typically matches current_period_end for active paid plans.';
COMMENT ON COLUMN public.user_subscriptions.last_provider_payment_id IS
  'Most recent verified Razorpay/mock payment id applied to this subscription.';

CREATE OR REPLACE FUNCTION public.admin_list_membership_emails(
  _status text DEFAULT NULL,
  _limit integer DEFAULT 200
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(_limit, 200), 1), 500);
BEGIN
  PERFORM public.require_admin();
  RETURN coalesce((
    SELECT jsonb_agg(row_to_json(x) ORDER BY x.created_at DESC)
    FROM (
      SELECT
        n.id,
        n.user_id,
        coalesce(p.display_name, p.username, split_part(u.email::text, '@', 1)) AS customer_name,
        coalesce(n.recipient_email, u.email::text) AS email,
        coalesce(s.plan_tier, n.metadata->>'plan_tier') AS plan_tier,
        coalesce(s.billing_interval, n.metadata->>'billing_interval') AS billing_interval,
        coalesce((n.metadata->>'amount_minor')::bigint, pay.charge_amount_minor) AS amount_minor,
        coalesce(n.metadata->>'currency', pay.charge_currency, 'INR') AS currency,
        coalesce(n.payment_id, pay.provider_payment_id) AS transaction_id,
        n.kind,
        n.template_type,
        n.status,
        n.sent_at,
        n.delivered_at,
        coalesce(n.last_error, n.error) AS failure_reason,
        n.attempt_count,
        n.provider_email_id,
        n.subscription_id,
        n.created_at
      FROM public.commerce_notifications n
      LEFT JOIN public.profiles p ON p.id = n.user_id
      LEFT JOIN auth.users u ON u.id = n.user_id
      LEFT JOIN public.user_subscriptions s ON s.id = n.subscription_id
      LEFT JOIN LATERAL (
        SELECT bp.charge_amount_minor, bp.charge_currency, bp.provider_payment_id
        FROM public.billing_payments bp
        WHERE n.payment_id IS NOT NULL
          AND (bp.provider_payment_id = n.payment_id OR bp.id::text = n.payment_id)
        ORDER BY bp.created_at DESC
        LIMIT 1
      ) pay ON true
      WHERE n.channel = 'email'
        AND n.kind IN (
          'membership_activation',
          'membership_renewal',
          'membership_upgrade',
          'membership_payment_failed',
          'membership_cancelled',
          'subscription'
        )
        AND (_status IS NULL OR n.status = _status)
      ORDER BY n.created_at DESC
      LIMIT v_limit
    ) x
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_membership_emails(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_membership_emails(text, integer) TO authenticated;

COMMENT ON FUNCTION public.admin_list_membership_emails(text, integer) IS
  'Admin-only membership transactional email ledger. Retry is performed by the app server after is_admin.';

-- Keep Gstore shipping admin joins valid after source_id became text.
CREATE OR REPLACE FUNCTION public.admin_list_gstore_shipping_summaries()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.require_admin();
  RETURN (
    SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC), '[]'::jsonb)
    FROM (
      SELECT
        o.id AS order_id,
        o.order_number,
        o.payment_status,
        o.order_status,
        o.created_at,
        s.id AS shipment_id,
        COALESCE(s.shipment_status, 'none') AS shipment_status,
        s.courier_name,
        s.awb,
        s.tracking_url,
        (s.tracking_url IS NOT NULL OR NULLIF(BTRIM(s.awb), '') IS NOT NULL) AS tracking_available,
        cn_email.status AS order_email_status,
        EXISTS (
          SELECT 1
          FROM gstore_order_items i
          LEFT JOIN gstore_product_fulfillment f ON f.product_slug = i.product_slug
          WHERE i.order_id = o.id
            AND (
              f.product_slug IS NULL
              OR (f.requires_shipping AND NOT f.logistics_ready)
            )
        ) AS logistics_incomplete
      FROM gstore_orders o
      LEFT JOIN LATERAL (
        SELECT gs.*
        FROM gstore_shipments gs
        WHERE gs.order_id = o.id
        ORDER BY gs.created_at DESC
        LIMIT 1
      ) s ON TRUE
      LEFT JOIN LATERAL (
        SELECT n.status
        FROM commerce_notifications n
        WHERE n.kind = 'gstore_order'
          AND n.source_id = o.id::text
          AND n.channel = 'email'
        LIMIT 1
      ) cn_email ON TRUE
    ) t
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_gstore_order_shipping_detail(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order jsonb;
  v_items jsonb;
  v_shipment jsonb;
  v_events jsonb;
  v_notifications jsonb;
  v_fulfillment jsonb;
  v_shipment_id uuid;
BEGIN
  PERFORM public.require_admin();

  SELECT to_jsonb(o) INTO v_order
  FROM gstore_orders o
  WHERE o.id = p_order_id;
  IF v_order IS NULL THEN
    RAISE EXCEPTION 'order not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.created_at), '[]'::jsonb) INTO v_items
  FROM gstore_order_items i
  WHERE i.order_id = p_order_id;

  SELECT to_jsonb(s), s.id INTO v_shipment, v_shipment_id
  FROM gstore_shipments s
  WHERE s.order_id = p_order_id
  ORDER BY s.created_at DESC
  LIMIT 1;

  v_shipment := COALESCE(v_shipment, 'null'::jsonb);

  IF v_shipment_id IS NOT NULL THEN
    SELECT COALESCE(jsonb_agg(to_jsonb(e) ORDER BY e.event_timestamp DESC NULLS LAST, e.created_at DESC), '[]'::jsonb)
    INTO v_events
    FROM gstore_shipment_events e
    WHERE e.shipment_id = v_shipment_id;
  ELSE
    v_events := '[]'::jsonb;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.created_at DESC), '[]'::jsonb)
  INTO v_notifications
  FROM commerce_notifications n
  WHERE (
    n.source_id = p_order_id::text
    AND n.kind IN ('gstore_order', 'gstore_order_cancelled', 'gstore_order_refunded')
  )
  OR (
    v_shipment_id IS NOT NULL
    AND (
      n.source_id = v_shipment_id::text
      OR n.source_id LIKE v_shipment_id::text || ':%'
    )
    AND n.kind LIKE 'gstore_shipment_%'
  );

  SELECT COALESCE(
    jsonb_agg(
      to_jsonb(f)
      ORDER BY f.product_slug
    ),
    '[]'::jsonb
  )
  INTO v_fulfillment
  FROM gstore_product_fulfillment f
  WHERE f.product_slug IN (
    SELECT DISTINCT i.product_slug FROM gstore_order_items i WHERE i.order_id = p_order_id
  );

  RETURN jsonb_build_object(
    'order', v_order,
    'items', v_items,
    'shipment', v_shipment,
    'shipment_events', v_events,
    'notifications', v_notifications,
    'fulfillment', v_fulfillment
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_gstore_shipping_summaries() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_get_gstore_order_shipping_detail(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_gstore_shipping_summaries() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_gstore_order_shipping_detail(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
