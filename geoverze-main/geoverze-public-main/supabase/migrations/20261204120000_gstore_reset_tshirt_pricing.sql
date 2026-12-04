-- Reset Gstore BASICS / PRIME signature tee MRPs (GST-inclusive, paise).
-- BASICS default ₹1,849; Monogram & Earthform ₹1,899; PRIME default ₹2,299; Bloom ₹2,499.
-- Retires active ledger rows without altering historical order line prices.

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
  ('golden-arc-tshirt', 'INR', 229900, 'system'),
  ('new-age-tshirt', 'INR', 229900, 'system'),
  ('orbit-tshirt', 'INR', 229900, 'system'),
  ('ignite', 'INR', 229900, 'system'),
  ('eden', 'INR', 229900, 'system'),
  ('pace', 'INR', 229900, 'system'),
  ('eclipse', 'INR', 229900, 'system'),
  ('midnight-black-tshirt', 'INR', 229900, 'system'),
  ('vanta', 'INR', 184900, 'system'),
  ('monogram', 'INR', 189900, 'system'),
  ('earthform', 'INR', 189900, 'system'),
  ('flux', 'INR', 184900, 'system'),
  ('vertical', 'INR', 184900, 'system'),
  ('vanta-midnight', 'INR', 184900, 'system'),
  ('vanta-sage', 'INR', 184900, 'system'),
  ('monogram-starlight', 'INR', 189900, 'system'),
  ('monogram-espresso', 'INR', 189900, 'system'),
  ('earthform-obsidian', 'INR', 189900, 'system'),
  ('earthform-umber', 'INR', 189900, 'system'),
  ('flux-crimson', 'INR', 184900, 'system'),
  ('flux-obsidian', 'INR', 184900, 'system'),
  ('vertical-bordeaux', 'INR', 184900, 'system'),
  ('vertical-pacific-teal', 'INR', 184900, 'system')
ON CONFLICT DO NOTHING;