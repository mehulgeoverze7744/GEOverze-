-- Customer order isolation: authenticated users read only rows where user_id = auth.uid().
-- Admins retain read via is_admin(). Guest checkout stays server-side (service role + guest_token).
-- Removes brittle JWT-claim guest SELECT on gstore_orders (guest lookup uses RPC / server functions).

BEGIN;

DROP POLICY IF EXISTS "Users can read own gstore orders" ON public.gstore_orders;
DROP POLICY IF EXISTS "Guest users can read own guest orders by token" ON public.gstore_orders;
DROP POLICY IF EXISTS gstore_orders_select_own ON public.gstore_orders;

CREATE POLICY gstore_orders_select_own
  ON public.gstore_orders
  FOR SELECT
  TO authenticated
  USING (user_id IS NOT NULL AND user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS gstore_orders_select_admin ON public.gstore_orders;
CREATE POLICY gstore_orders_select_admin
  ON public.gstore_orders
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Users can read items of own gstore orders" ON public.gstore_order_items;
DROP POLICY IF EXISTS gstore_order_items_select_own ON public.gstore_order_items;

CREATE POLICY gstore_order_items_select_own
  ON public.gstore_order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.gstore_orders o
      WHERE o.id = gstore_order_items.order_id
        AND o.user_id IS NOT NULL
        AND o.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS gstore_order_items_select_admin ON public.gstore_order_items;
CREATE POLICY gstore_order_items_select_admin
  ON public.gstore_order_items
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Users can read payments for own gstore orders" ON public.gstore_payments;
DROP POLICY IF EXISTS gstore_payments_select_own ON public.gstore_payments;

CREATE POLICY gstore_payments_select_own
  ON public.gstore_payments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.gstore_orders o
      WHERE o.id = gstore_payments.order_id
        AND o.user_id IS NOT NULL
        AND o.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS gstore_payments_select_admin ON public.gstore_payments;
CREATE POLICY gstore_payments_select_admin
  ON public.gstore_payments
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin()));

-- Writes only through SECURITY DEFINER RPCs (no direct client mutation).
REVOKE INSERT, UPDATE, DELETE ON public.gstore_orders FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.gstore_order_items FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.gstore_payments FROM anon, authenticated;

COMMIT;

COMMENT ON POLICY gstore_orders_select_own ON public.gstore_orders IS
  'Signed-in customers: own orders only (user_id = auth.uid()). Guest orders excluded.';