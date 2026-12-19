-- Webhook event diagnostics and explicit processing status (no change to idempotency keys).

ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS processing_status TEXT NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received', 'processing', 'processed', 'failed'));

ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS provider_payment_id TEXT;

ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS provider_order_id TEXT;

CREATE OR REPLACE FUNCTION public.mark_payment_webhook_event(
  p_id UUID,
  p_processed BOOLEAN,
  p_error TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.payment_webhook_events
  SET processed = p_processed,
      processing_error = LEFT(p_error, 2000),
      processing_status = CASE
        WHEN p_processed THEN 'processed'
        WHEN p_error IS NOT NULL AND length(trim(p_error)) > 0 THEN 'failed'
        ELSE processing_status
      END,
      processed_at = CASE WHEN p_processed THEN NOW() ELSE processed_at END
  WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.patch_payment_webhook_event_context(
  p_id UUID,
  p_provider_payment_id TEXT DEFAULT NULL,
  p_provider_order_id TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.payment_webhook_events
  SET provider_payment_id = COALESCE(NULLIF(trim(p_provider_payment_id), ''), provider_payment_id),
      provider_order_id = COALESCE(NULLIF(trim(p_provider_order_id), ''), provider_order_id),
      processing_status = CASE
        WHEN processing_status = 'received' THEN 'processing'
        ELSE processing_status
      END
  WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.patch_payment_webhook_event_context(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.patch_payment_webhook_event_context(uuid, text, text) TO service_role;