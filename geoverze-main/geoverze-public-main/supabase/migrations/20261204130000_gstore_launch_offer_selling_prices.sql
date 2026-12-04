-- Launch-offer selling prices (GST-inclusive paise). List MRPs remain for display only in app code.
-- Retires prior active rows for listed slugs without altering historical order line prices.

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
  ('cherry-blossom-tshirt', 'INR', 249900, 'system'),
  ('golden-arc-tshirt', 'INR', 169900, 'system'),
  ('new-age-tshirt', 'INR', 169900, 'system'),
  ('orbit-tshirt', 'INR', 169900, 'system'),
  ('ignite', 'INR', 169900, 'system'),
  ('eden', 'INR', 169900, 'system'),
  ('pace', 'INR', 169900, 'system'),
  ('eclipse', 'INR', 169900, 'system'),
  ('midnight-black-tshirt', 'INR', 169900, 'system'),
  ('vanta', 'INR', 109900, 'system'),
  ('monogram', 'INR', 119900, 'system'),
  ('earthform', 'INR', 119900, 'system'),
  ('flux', 'INR', 109900, 'system'),
  ('vertical', 'INR', 109900, 'system'),
  ('vanta-midnight', 'INR', 109900, 'system'),
  ('vanta-sage', 'INR', 109900, 'system'),
  ('monogram-starlight', 'INR', 119900, 'system'),
  ('monogram-espresso', 'INR', 119900, 'system'),
  ('earthform-obsidian', 'INR', 119900, 'system'),
  ('earthform-umber', 'INR', 119900, 'system'),
  ('flux-crimson', 'INR', 109900, 'system'),
  ('flux-obsidian', 'INR', 109900, 'system'),
  ('vertical-bordeaux', 'INR', 109900, 'system'),
  ('vertical-pacific-teal', 'INR', 109900, 'system')
ON CONFLICT DO NOTHING;