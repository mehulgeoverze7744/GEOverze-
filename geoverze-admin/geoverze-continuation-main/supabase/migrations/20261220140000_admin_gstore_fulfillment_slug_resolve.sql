-- Lookup-only ORBIT alias for admin shipping RPCs (does not rewrite order lines or recreate legacy rows).

CREATE OR REPLACE FUNCTION public.gstore_resolve_fulfillment_slug(p_line_slug text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_line_slug = 'new-age-tshirt' THEN 'orbit-tshirt'
    ELSE p_line_slug
  END;
$$;

REVOKE ALL ON FUNCTION public.gstore_resolve_fulfillment_slug(text) FROM PUBLIC;

-- List RPC: preserve production notification/email joins; resolve fulfilment slug on logistics check only.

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
          LEFT JOIN gstore_product_fulfillment f
            ON f.product_slug = public.gstore_resolve_fulfillment_slug(i.product_slug)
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

-- Detail RPC: preserve production notification matching; resolve fulfilment slugs for legacy ORBIT lines.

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
    SELECT DISTINCT public.gstore_resolve_fulfillment_slug(i.product_slug)
    FROM gstore_order_items i
    WHERE i.order_id = p_order_id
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

NOTIFY pgrst, 'reload schema';