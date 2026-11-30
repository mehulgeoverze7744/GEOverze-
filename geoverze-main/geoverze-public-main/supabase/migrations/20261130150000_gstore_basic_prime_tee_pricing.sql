-- BASIC series tees: ₹999 (99900 paise) / 399 credits
-- PRIME series tees: ₹1,699 (169900 paise) / 499 credits
-- Retires active ledger rows for listed slugs without altering historical order line prices.

UPDATE public.gstore_price_entries
SET
  is_active = false,
  valid_until = NOW()
WHERE currency_code = 'INR'
  AND is_active = true
  AND product_slug IN (
    'cherry-blossom-tshirt',
    'golden-arc-tshirt',
    'new-age-tshirt',
    'orbit-tshirt',
    'ignite',
    'eden',
    'pace',
    'eclipse',
    'midnight-black-tshirt',
    'vanta',
    'monogram',
    'earthform',
    'flux',
    'vertical',
    'vanta-midnight',
    'vanta-sage',
    'monogram-starlight',
    'monogram-espresso',
    'earthform-obsidian',
    'earthform-umber',
    'flux-crimson',
    'flux-obsidian',
    'vertical-bordeaux',
    'vertical-pacific-teal'
  );

INSERT INTO public.gstore_price_entries (product_slug, currency_code, price_minor, created_by)
VALUES
  ('cherry-blossom-tshirt', 'INR', 169900, 'system'),
  ('golden-arc-tshirt', 'INR', 169900, 'system'),
  ('new-age-tshirt', 'INR', 169900, 'system'),
  ('orbit-tshirt', 'INR', 169900, 'system'),
  ('ignite', 'INR', 169900, 'system'),
  ('eden', 'INR', 169900, 'system'),
  ('pace', 'INR', 169900, 'system'),
  ('eclipse', 'INR', 169900, 'system'),
  ('midnight-black-tshirt', 'INR', 169900, 'system'),
  ('vanta', 'INR', 99900, 'system'),
  ('monogram', 'INR', 99900, 'system'),
  ('earthform', 'INR', 99900, 'system'),
  ('flux', 'INR', 99900, 'system'),
  ('vertical', 'INR', 99900, 'system'),
  ('vanta-midnight', 'INR', 99900, 'system'),
  ('vanta-sage', 'INR', 99900, 'system'),
  ('monogram-starlight', 'INR', 99900, 'system'),
  ('monogram-espresso', 'INR', 99900, 'system'),
  ('earthform-obsidian', 'INR', 99900, 'system'),
  ('earthform-umber', 'INR', 99900, 'system'),
  ('flux-crimson', 'INR', 99900, 'system'),
  ('flux-obsidian', 'INR', 99900, 'system'),
  ('vertical-bordeaux', 'INR', 99900, 'system'),
  ('vertical-pacific-teal', 'INR', 99900, 'system')
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.gstore_credit_price_for_slug(p_slug TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_slug
    WHEN 'different-by-default' THEN 150
    WHEN 'off-the-map' THEN 150
    WHEN 'main-character-energy' THEN 150
    WHEN 'the-random-archive' THEN 150
    WHEN 'vanta' THEN 399
    WHEN 'monogram' THEN 399
    WHEN 'earthform' THEN 399
    WHEN 'flux' THEN 399
    WHEN 'vertical' THEN 399
    WHEN 'vanta-midnight' THEN 399
    WHEN 'vanta-sage' THEN 399
    WHEN 'monogram-starlight' THEN 399
    WHEN 'monogram-espresso' THEN 399
    WHEN 'earthform-obsidian' THEN 399
    WHEN 'earthform-umber' THEN 399
    WHEN 'flux-crimson' THEN 399
    WHEN 'flux-obsidian' THEN 399
    WHEN 'vertical-bordeaux' THEN 399
    WHEN 'vertical-pacific-teal' THEN 399
    WHEN 'cherry-blossom-tshirt' THEN 499
    WHEN 'golden-arc-tshirt' THEN 499
    WHEN 'orbit-tshirt' THEN 499
    WHEN 'ignite' THEN 499
    WHEN 'eden' THEN 499
    WHEN 'pace' THEN 499
    WHEN 'eclipse' THEN 499
    WHEN 'new-age-tshirt' THEN 499
    WHEN 'midnight-black-tshirt' THEN 499
    ELSE NULL
  END;
$$;