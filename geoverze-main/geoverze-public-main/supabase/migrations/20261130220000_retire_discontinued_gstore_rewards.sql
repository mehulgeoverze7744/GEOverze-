-- Deactivate discontinued Gstore rewards (themes + paired avatar SKUs).
-- Historical entitlements and order line snapshots are preserved.
-- Users who already own these items keep access via entitlement records.

UPDATE public.store_products
SET
  active = false,
  updated_at = NOW()
WHERE slug IN (
  'theme-deep-space',
  'theme-sandstone',
  'avatar-navigator',
  'avatar-astronomer'
);