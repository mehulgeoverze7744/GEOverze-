-- BASICS colour-variant SKUs share the same GST-inclusive MRP as their design line.

INSERT INTO public.gstore_price_entries (product_slug, currency_code, price_minor, created_by)
VALUES
  ('vanta-midnight', 'INR', 269900, 'system'),
  ('vanta-sage', 'INR', 269900, 'system'),
  ('monogram-starlight', 'INR', 269900, 'system'),
  ('monogram-espresso', 'INR', 269900, 'system'),
  ('earthform-obsidian', 'INR', 269900, 'system'),
  ('earthform-umber', 'INR', 269900, 'system'),
  ('flux-crimson', 'INR', 269900, 'system'),
  ('flux-obsidian', 'INR', 269900, 'system'),
  ('vertical-bordeaux', 'INR', 269900, 'system'),
  ('vertical-pacific-teal', 'INR', 269900, 'system')
ON CONFLICT DO NOTHING;

INSERT INTO public.gstore_product_fulfillment (product_slug, requires_shipping)
SELECT slug, true
FROM (VALUES
  ('vanta-midnight'),
  ('vanta-sage'),
  ('monogram-starlight'),
  ('monogram-espresso'),
  ('earthform-obsidian'),
  ('earthform-umber'),
  ('flux-crimson'),
  ('flux-obsidian'),
  ('vertical-bordeaux'),
  ('vertical-pacific-teal')
) AS v(slug)
ON CONFLICT (product_slug) DO NOTHING;