-- Additive GVRZE Library Fashion segment.
-- Idempotent. Does not truncate or rewrite Geography articles.
-- Do not apply to production until reviewed.

DO $$
DECLARE
  constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'library_resources'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%subject_category%'
  LOOP
    EXECUTE format('ALTER TABLE public.library_resources DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END $$;

insert into public.library_creators (
  handle, display_name, role, bio, art_key, verified, location, joined_at
) values (
  'gvrze-studio',
  'GVRZE Studio',
  'Official GVRZE Library Creator',
  'The official editorial team behind GVRZE Library — geography, maps, cultural insights, and the Fashion desk.',
  'gvrze-emblem',
  true,
  'Mumbai, India',
  '2024-01-01'
) on conflict (handle) do update set
  display_name = excluded.display_name,
  role = excluded.role,
  bio = excluded.bio,
  updated_at = now();

insert into public.library_resources (
  id, slug, title, dek, subject_category, continent, difficulty,
  author_handle, status, resource_kind, language, country, region,
  published_at, read_time_minutes, tags, featured, min_access_tier,
  seo_meta_title, seo_meta_description, seo_og_title, seo_og_description,
  seo_canonical_path, cover_art_key, cover_label
) values (
  'b7e14f6a-2c91-4d33-9a70-11c8f0d4a101',
  'big-fits-main-character-energy',
  'Big Fits, Main-Character Energy: The New Streetwear Uniform',
  'Oversized tees, baggy denim and relaxed silhouettes are not a mistake — they are the current street uniform. Here is how the cut evolved, and how to wear the volume without looking unstructured.',
  'streetwear',
  'global',
  'beginner',
  'gvrze-studio',
  'published',
  'article',
  'English',
  null,
  null,
  '2026-12-22 10:00:00+00',
  7,
  array['streetwear', 'oversized', 'baggy-denim', 'personal-style', 'gvrze-studio'],
  false,
  null,
  'Big Fits, Main-Character Energy: The New Streetwear Uniform — GVRZE Library',
  'Oversized tees, baggy denim and relaxed silhouettes are not a mistake — they are the current street uniform. Here is how the cut evolved, and how to wear the volume without looking unstructured.',
  'Big Fits, Main-Character Energy: The New Streetwear Uniform — GVRZE Library',
  'Oversized tees, baggy denim and relaxed silhouettes are not a mistake — they are the current street uniform. Here is how the cut evolved, and how to wear the volume without looking unstructured.',
  '/geolibrary/article/big-fits-main-character-energy',
  '/assets/geolibrary/articles/big-fits-main-character-energy.jpg',
  'Big Fits, Main-Character Energy: The New Streetwear Uniform'
) on conflict (slug) do update set
  title = excluded.title,
  dek = excluded.dek,
  subject_category = excluded.subject_category,
  continent = excluded.continent,
  difficulty = excluded.difficulty,
  author_handle = excluded.author_handle,
  status = excluded.status,
  published_at = excluded.published_at,
  read_time_minutes = excluded.read_time_minutes,
  tags = excluded.tags,
  min_access_tier = excluded.min_access_tier,
  seo_meta_title = excluded.seo_meta_title,
  seo_meta_description = excluded.seo_meta_description,
  seo_og_title = excluded.seo_og_title,
  seo_og_description = excluded.seo_og_description,
  seo_canonical_path = excluded.seo_canonical_path,
  cover_art_key = excluded.cover_art_key,
  cover_label = excluded.cover_label,
  updated_at = now();

insert into public.library_resource_stats (resource_id, view_count, like_count, bookmark_count)
select id, 0, 0, 0 from public.library_resources where slug = 'big-fits-main-character-energy'
on conflict (resource_id) do nothing;

delete from public.library_resource_blocks
where resource_id = (select id from public.library_resources where slug = 'big-fits-main-character-energy');

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 0, 'paragraph', '{"text":"The current street uniform is not trying to disappear into the crowd. It is trying to occupy space on purpose. Boxy tees that hang off the shoulder, denim that pools at the trainer, jackets cut like they were borrowed from someone two sizes up — this is the silhouette that has quietly replaced the skinny-everything decade. Call it main-character energy if you want. The more useful way to read it is proportion. Oversized clothing is a design language: volume, drape, and the gap between the body and the cloth. When that language is spoken well, the fit looks intentional. When it is spoken badly, it looks like laundry day."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 1, 'paragraph', '{"text":"This is not a brand-new idea. Hip-hop in the 1990s made roomy tees, baggy jeans and team jerseys a public uniform. Skate culture needed fabric that could survive a fall. Japanese street labels such as A Bathing Ape and Undercover treated oversized graphics as architecture, not decoration. What changed in the 2010s was the luxury translation. Demna’s Vetements collections, then Balenciaga, took the slouch of a souvenir hoodie and put it on a runway. Fear of God stretched the American church-hoodie into eveningwear. Yeezy made the empty, heavy tee a global default. By the time TikTok started calling every loose outfit “the fit,” the silhouette had already been through subculture, luxury, and the high street."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 2, 'heading', '{"id":"how-oversized-evolved","text":"How oversized fashion actually evolved"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 3, 'paragraph', '{"text":"Oversized clothing keeps returning because it solves a problem fitted clothing cannot: it lets the wearer control how much of themselves they show. A skinny jean announces the body. A wide-leg jean announces the stance. That difference matters in cities, on campuses, and on camera. Streetwear has always been as much about how you stand still as how you move. The 2014–2017 Vetements moment mattered because it made that stance expensive. Suddenly a hoodie that looked two sizes too big was not a mistake; it was a cut. High-street copies followed, as they always do, and the silhouette leaked into school uniforms, office-casual Fridays, and airport outfits."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 4, 'list', '{"items":["1990s hip-hop and skatewear treated volume as attitude and function, not sloppiness.","Japanese street labels made oversized graphics a composition problem: where does the print sit on a big canvas?","2010s luxury (Vetements, Balenciaga, Fear of God) industrialised the slouch.","2020s streetwear absorbed that cut as default: boxy tees, carpenter jeans, and trainers that can hold the hem."]}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 5, 'image', '{"art":"fashion-boxy-tee","caption":"A relaxed hoodie against a city grid — volume first, branding second. The oversized top works when the rest of the outfit has an edge.","external_src":"/assets/geolibrary/body/fashion-boxy-tee.jpg","credit":"Tyler Nix / Pexels"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 6, 'heading', '{"id":"proportion-and-style","text":"Proportion is the whole outfit"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 7, 'paragraph', '{"text":"Personal style in oversized clothing is not about buying the largest size on the rack. It is about one tight measurement and one loose one. If the tee is huge, the shoe needs presence — a chunky sneaker, a boot with a welt, something the eye can land on. If the jeans are wide, the jacket can be shorter, or the waist can be cinched. Stylists talk about “balance” because the camera, and the pavement, punish two big volumes stacked with no break. The people who look unstructured are usually wearing three oversized pieces and no structure at all: no shoe, no belt, no defined shoulder."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 8, 'reference', '{"blockType":"callout","variant":"key-idea","text":"Pick one hero volume. If the jeans are the story, keep the top simpler. If the tee is the story, give the hem somewhere to stop — a boot, a stacked sock, a visible shoe."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 9, 'paragraph', '{"text":"There is also a cultural reason the silhouette stuck. After a decade of performance bodies and stretch denim, a lot of people wanted clothes that did not require a body to justify them. Oversized pieces are more forgiving in heat, in transit, and in photographs taken from a high angle on a phone. They photograph as attitude even when the wearer is standing still. That is the main-character trick: the clothes do some of the posing for you."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 10, 'heading', '{"id":"baggy-denim-tees","text":"Baggy denim, boxy tees, relaxed silhouettes"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 11, 'paragraph', '{"text":"Baggy denim in 2026 is not the same as 2003 JNCO cosplay, even when the internet pretends it is. The current cut is usually a straight or slight taper from a dropped crotch or a carpenter workwear pattern — think Levi’s 568 Stay Loose, Dickies 874s worn long, or Japanese wide-leg selvedge rather than a costume triangle. The wash matters as much as the width. A clean indigo wide-leg reads editorial. A whiskered, destroyed pair reads costume unless the rest of the outfit is extremely quiet."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 12, 'image', '{"art":"fashion-oversized-denim","caption":"Denim is still the backbone of the uniform. Width, wash and rise do more work than logos.","external_src":"/assets/geolibrary/body/fashion-oversized-denim.jpg","credit":"Pixabay / Pexels"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 13, 'paragraph', '{"text":"The boxy tee is the other half of the uniform. A good one has a square shoulder, a short-to-regular length (not a dress), and a neckline that does not collapse. Heavyweight cotton — 220gsm and up — is why some ₹1,500 tees look like sleepwear and some ₹2,000 tees look like design. Print placement is the other tell. A small chest mark sits on a boxy tee like a stamp. A huge back graphic needs the extra canvas. That is why so many contemporary street labels, including GVRZE’s own graphic programme, design for the back: oversized clothing is a billboard you wear while walking away."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 14, 'facts', '{"title":"A practical oversized kit","facts":[{"label":"Tee","value":"Boxy, heavyweight, hem at hip — not mid-thigh"},{"label":"Denim","value":"Straight or wide, break at the shoe, belt optional but useful"},{"label":"Outer","value":"One structured piece: coach jacket, cropped bomber, or chore coat"},{"label":"Shoe","value":"Chunky sneaker or boot so the hem has a destination"}]}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 15, 'heading', '{"id":"layering","text":"Layering without looking like a pile"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 16, 'paragraph', '{"text":"Layering oversized clothes is a density problem. Two heavy pieces fight. The working formula is thin-under-thick or short-over-long. A fitted long-sleeve under a boxy tee. A mesh vest over a hoodie. A cropped jacket over a long tee so the hip still shows. Japanese street style has been doing this for decades: the inner layer defines the body, the outer layer defines the outline. Western streetwear often skips the inner layer and wonders why the outline looks accidental."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 17, 'list', '{"items":["Keep one layer close to the body so the big piece has a reference point.","Crop or tuck something — a jacket hem, a tee corner, a visible belt — so the waist is not a mystery.","Avoid stacking three hoodies. That is not layering; that is insulation.","Let colour do work: a muted base with one loud graphic reads cleaner than four competing prints."]}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 18, 'heading', '{"id":"identity","text":"Streetwear as identity, not costume"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 19, 'paragraph', '{"text":"Clothes this large are easy to hide in, which is why some people treat oversized fashion as a refusal to be seen. The more interesting use is the opposite. A graphic tee is a public sentence. A pair of wide cargos says you are willing to look a little extra on a Tuesday. Streetwear has always been a membership card — to a scene, a city, a soundtrack. The current uniform just happens to be roomy. That is why forcing slang into every outfit caption misses the point. The identity is in the cut, the shoe, and whether the clothes look like they belong to you."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 20, 'quote', '{"text":"The fit is not the size on the label. The fit is whether the silhouette still has a decision in it.","attribution":"GVRZE Studio"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 21, 'heading', '{"id":"balanced-outfits","text":"How to keep the uniform from falling apart"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 22, 'paragraph', '{"text":"Start with the shoe. If the sneaker is flat and skinny, wide trousers will swallow it and the whole look sinks. Then set the rise of the trouser — a higher rise with a tucked or half-tucked tee will look more “styled” than a low, sliding waistband. Then pick the tee length. If it covers the entire pocket of the jean, size down or get it shortened. Tailoring an oversized piece is not a contradiction; it is how luxury customers already wear them. Finally, add one sharp object: glasses, a ring, a bag with a hard line. Soft clothes need a hard accent."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 23, 'reference', '{"blockType":"dualCompare","title":"Unstructured vs. composed","leftTitle":"Looks accidental","leftItems":["Three oversized layers, no shoe presence","Hem covering the entire trainer","Belt loops empty and waist sliding","Every print competing at once"],"rightTitle":"Looks composed","rightItems":["One hero volume, one defined edge","Hem breaking on the shoe","Waist implied by a belt, tuck, or cropped jacket","One graphic, everything else quieter"]}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 24, 'paragraph', '{"text":"Heat changes the brief. An oversized tee in a dry winter city is easy. The same tee in a humid afternoon needs a fabric that does not cling and a length that still moves air. That is why heavyweight cotton is not automatically better, even if it photographs better. A 180gsm boxy tee with a strong shoulder can beat a 280gsm sleepshirt in real weather. Streetwear that only works in an air-conditioned mall is not streetwear. It is a fitting-room illusion. Try the fit standing, walking, and sitting on a low stool — the three poses the clothes will actually live in."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 25, 'heading', '{"id":"conclusion","text":"The uniform is a tool"}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 26, 'paragraph', '{"text":"Oversized streetwear survived because it is useful, photogenic, and culturally loaded — not because a single season declared baggy jeans “back.” The new street uniform is a set of proportions you can tune: more volume on top, more volume below, or a clean break in the middle. Main-character energy is just what it looks like when those decisions are visible. Wear the space. Just do not forget the outline."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 27, 'reference', '{"blockType":"callout","variant":"key-idea","text":"If the outfit could be explained in one sentence — “wide jean, boxy tee, heavy shoe” — you are already ahead of most of the timeline."}'::jsonb
from public.library_resources where slug = 'big-fits-main-character-energy';

insert into public.library_resources (
  id, slug, title, dek, subject_category, continent, difficulty,
  author_handle, status, resource_kind, language, country, region,
  published_at, read_time_minutes, tags, featured, min_access_tier,
  seo_meta_title, seo_meta_description, seo_og_title, seo_og_description,
  seo_canonical_path, cover_art_key, cover_label
) values (
  'c8f25a7b-3d02-4e44-8b81-22d9e1e5b202',
  'outside-the-box-gorpcore',
  'Outside the Box: How Gorpcore Took Over the Streets',
  'Trail shells and technical sneakers did not suddenly become fashion. Gorpcore named a long leak of outdoor function into city clothes — and some of it is staying.',
  'fashion-trends',
  'global',
  'intermediate',
  'gvrze-studio',
  'published',
  'article',
  'English',
  null,
  null,
  '2026-12-22 11:00:00+00',
  7,
  array['gorpcore', 'arcteryx', 'salomon', 'technical-apparel', 'streetwear'],
  false,
  'basic',
  'Outside the Box: How Gorpcore Took Over the Streets — GVRZE Library',
  'Trail shells and technical sneakers did not suddenly become fashion. Gorpcore named a long leak of outdoor function into city clothes — and some of it is staying.',
  'Outside the Box: How Gorpcore Took Over the Streets — GVRZE Library',
  'Trail shells and technical sneakers did not suddenly become fashion. Gorpcore named a long leak of outdoor function into city clothes — and some of it is staying.',
  '/geolibrary/article/outside-the-box-gorpcore',
  '/assets/geolibrary/articles/outside-the-box-gorpcore.jpg',
  'Outside the Box: How Gorpcore Took Over the Streets'
) on conflict (slug) do update set
  title = excluded.title,
  dek = excluded.dek,
  subject_category = excluded.subject_category,
  continent = excluded.continent,
  difficulty = excluded.difficulty,
  author_handle = excluded.author_handle,
  status = excluded.status,
  published_at = excluded.published_at,
  read_time_minutes = excluded.read_time_minutes,
  tags = excluded.tags,
  min_access_tier = excluded.min_access_tier,
  seo_meta_title = excluded.seo_meta_title,
  seo_meta_description = excluded.seo_meta_description,
  seo_og_title = excluded.seo_og_title,
  seo_og_description = excluded.seo_og_description,
  seo_canonical_path = excluded.seo_canonical_path,
  cover_art_key = excluded.cover_art_key,
  cover_label = excluded.cover_label,
  updated_at = now();

insert into public.library_resource_stats (resource_id, view_count, like_count, bookmark_count)
select id, 0, 0, 0 from public.library_resources where slug = 'outside-the-box-gorpcore'
on conflict (resource_id) do nothing;

delete from public.library_resource_blocks
where resource_id = (select id from public.library_resources where slug = 'outside-the-box-gorpcore');

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 0, 'paragraph', '{"text":"Gorpcore is not “hiking clothes discovered fashion last Tuesday.” Outdoor kit has been leaking into cities for years: The North Face Nuptse on subway platforms, Patagonia fleeces in offices, trail runners that never see dirt. What the word names is more specific. In 2017, writer Jason Chen used “gorpcore” in Highsnobiety to describe a look built from functional outdoor clothing — the snack acronym GORP, “good ol’ raisins and peanuts,” standing in for trail culture. The point was not that people had started camping. The point was that technical fabric, taped seams and trail footwear had become a fashion statement with its own taste hierarchy."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 1, 'paragraph', '{"text":"By the early 2020s the look was everywhere, which is usually when a trend gets declared dead. That is the wrong autopsy. Gorpcore did not vanish; it got digested. Arc’teryx shells showed up in downtown photo dumps. Salomon XT-6s left the trail-running aisle and entered fashion lookbooks. Luxury houses borrowed the silhouette — Balenciaga’s hiking-adjacent staging, Gucci’s 2020 collaboration with The North Face — while outdoor brands discovered they had a second customer who might never summit anything. The interesting question in 2026 is not whether gorpcore is “in.” It is which parts of it became permanent wardrobe grammar."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 2, 'heading', '{"id":"what-gorpcore-means","text":"What gorpcore actually means"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 3, 'paragraph', '{"text":"At street level, gorpcore is a preference for clothes that look like they could survive weather. Gore-Tex and similar membranes. Zippers that seal. Pockets you could put a map in, even if you put AirPods in them instead. Earth tones, signal oranges, and the occasional acid lime that outdoor brands use so a body can be spotted on a ridge. The aesthetic is competence theatre: you may be walking to a café, but the jacket implies a ridgeline. That theatre is why the look spread. In a feed full of delicate fashion, a hard shell reads as serious."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 4, 'reference', '{"blockType":"callout","variant":"key-idea","text":"Gorpcore is not a synonym for “ugly hiking pants.” It is the fashioning of outdoor function — membranes, hardware, trail last shapes — as city clothing."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 5, 'image', '{"art":"fashion-gorpcore-pack","caption":"Packs, poles and shells were designed for terrain. Fashion borrowed the outline, then argued about whether the dirt was required.","external_src":"/assets/geolibrary/body/fashion-gorpcore-pack.jpg","credit":"Pexels"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 6, 'heading', '{"id":"function-as-fashion","text":"When function became the flex"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 7, 'paragraph', '{"text":"Outdoor clothing earned its reputation the slow way. Arc’teryx, founded in North Vancouver in 1989, built a cult around patterning and laminate quality long before hypebears cared. Salomon’s trail running shoes, especially the XT-6, were tools: aggressive lugs, an EnergyCell midsole, a shape meant for unstable ground. The North Face and Patagonia sold technical and lifestyle lines in parallel for years. Fashion did not invent these objects. Fashion noticed that they already had a silhouette, a colour story, and a reputation for being expensive for a reason."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 8, 'paragraph', '{"text":"The status shift is easier to see in resale than in press releases. Certain Arc’teryx shells became grail objects in Seoul, Tokyo and London street snaps. Salomon XT-6 colourways started behaving like limited sneakers. That is the tell. Once a shoe has a drop culture, it has left pure utility. None of this required claiming that everyone in a Beta jacket was now a mountaineer. It required admitting that “this thing was designed to work” had become a luxury cue, the way hand-stitching used to be."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 9, 'list', '{"items":["Arc’teryx — patterning and laminate quality as quiet flex.","Salomon XT-6 — a trail shoe that developed sneaker-style colourway culture.","The North Face — from mountain hardware to a city puffer uniform.","Patagonia — technical fleece plus a lifestyle argument about how clothes are made."]}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 10, 'heading', '{"id":"technical-fabrics","text":"Technical fabrics, practical design"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 11, 'paragraph', '{"text":"The materials are the plot. A 3-layer shell is not a fashion fabric that happens to be waterproof; it is a sandwich of membrane and textiles meant to move sweat out and keep rain off. Pit zips exist because people overheat. A trail last is wider or more aggressive because ankles roll. When those details migrate into city clothes, you get hybrid pieces: a shell worn over a hoodie, cargos with stretch, sneakers with trail DNA and a lifestyle outsole. Some of that is honest. Some of it is a fashion house printing “GORE-TEX” on a thing that will mostly see pavement. The wearer can still choose the honest version."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 12, 'image', '{"art":"fashion-trail-footwear","caption":"Performance footwear taught fashion a new last: thicker midsoles, visible tech, shoes that look like they have a job.","external_src":"/assets/geolibrary/body/fashion-trail-footwear.jpg","credit":"Pexels"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 13, 'facts', '{"title":"Gorpcore, decoded","facts":[{"label":"Word origin","value":"Jason Chen, Highsnobiety, 2017"},{"label":"GORP","value":"Trail mix: good ol'' raisins and peanuts"},{"label":"Key shoe","value":"Salomon XT-6 (trail tool turned fashion staple)"},{"label":"Key shell","value":"Arc''teryx technical jackets, widely copied in outline"}]}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 14, 'heading', '{"id":"luxury-crossover","text":"Streetwear, luxury, and the outdoor aisle"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 15, 'paragraph', '{"text":"Luxury did not “discover” the mountain. It licensed the codes. Gucci’s collaboration with The North Face in 2020 put logo heat on down and nylon that already had a fanbase. Balenciaga’s shows under Demna repeatedly staged hiking, mud, and oversized outerwear as fashion theatre. Moncler had been selling the idea of alpine luxury for decades. The crossover worked because both sides got something: outdoor brands reached a customer who shops mood, and fashion houses got hardware that looked more serious than another logo hoodie."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 16, 'paragraph', '{"text":"Streetwear was the middleman. Supreme’s North Face collaborations, Palace’s outdoor-adjacent pieces, and a thousand smaller labels taught a generation that a puffer could be a hype object. Once that door was open, a true technical jacket did not look alien on a night out. It looked like the grown-up version of the same impulse."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 17, 'paragraph', '{"text":"A quieter line of the same story is Veilance, Arc’teryx’s urban label launched in 2009 — years before gorpcore had a nickname. Veilance took mountaineering patterning and stripped the neon: matte fabrics, clean zips, trousers cut for a commute. That is useful context. The fashion internet often acts as if outdoor clothing arrived in cities in 2019. Technical apparel companies had already built city products; street photography simply made the mountain line famous. Snow Peak’s camp-to-city pieces and The North Face’s Urban Exploration line belong to the same long leak. Hype accelerated a transfer that product teams had already started."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 18, 'paragraph', '{"text":"Salomon’s fashion afterlife is the other case study. The XT-6 existed as a trail-running shoe before it became a lookbook object. Advanced, the company’s more experimental line, and later lifestyle colourways taught retailers to put the shoe next to sneakers instead of only next to gaiters. Copies followed, as they always do: chunky lugged soles on fashion sneakers that will never see mud. The original still has a job. That is why it survived the meme. When a silhouette is only a joke, it dies with the joke. When it still grips wet pavement better than a cupsole, it stays in the rotation after the captions move on."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 19, 'heading', '{"id":"everyday-gorp","text":"Wearing it on a normal day"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 20, 'paragraph', '{"text":"You do not need a full kit. One technical piece is enough to change an outfit’s register. A shell over a boxy tee. Trail sneakers with wide trousers instead of a white leather court shoe. A fleece that actually pills less than a fashion knit. The mistake is dressing as if you are about to rope up for a glacier on the way to the metro. Mix the function with something human: a graphic tee, a silver chain, a tote that is not a hydration pack. Gorpcore as total look is costume. Gorpcore as one honest layer is style."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 21, 'reference', '{"blockType":"dualCompare","title":"Trail kit vs. city kit","leftTitle":"Built for terrain","leftItems":["Membrane shell, pit zips, helmet-compatible hood","Aggressive lugs, trail last, gaiter-friendly collar","Pack with hip belt and hydration","High-visibility colour for search and rescue"],"rightTitle":"What fashion kept","rightItems":["Clean shell outline, matte nylon, visible hardware","Chunky technical sneaker on pavement","Small sling or backpack as accessory","Earth tones and one signal colour"]}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 22, 'list', '{"items":["One shell or fleece, not a head-to-toe catalogue page.","Pair technical shoes with tailored or street trousers, not only hiking pants.","Let the hardware show — zips and toggles are part of the design.","Skip fake “expedition” branding on garments that cannot handle rain."]}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 23, 'paragraph', '{"text":"Climate is the unwritten styling note. A three-layer hardshell in a humid city is a different garment than the same shell on a cold ridge. In much of India, the useful gorpcore piece is often the lightest honest one: a packable windshirt, a fleece that breathes, a trail sneaker that dries. Buying the heaviest expedition jacket because it photographed well in Seoul is how people end up owning a costume. Match the membrane to the monsoon you actually have. Function, remember, was the original flex."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 24, 'heading', '{"id":"after-the-peak","text":"After the peak-hype years"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 25, 'paragraph', '{"text":"Peak gorpcore-as-content was roughly 2020–2022: locked-down walks, a boom in outdoor retail, and a lot of beige on TikTok. Declaring it over in 2026 misses what remained. Technical sneakers did not return to being a niche. Shells did not go back to only living in climbing shops. What faded was the obligation to wear the full kit as a personality. That is a healthy edit. Trends that leave behind a better default — a shoe with grip, a jacket that actually sheds rain — are not failures. They are how wardrobes improve. The culture kept the tools and dropped the thesis statement."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 26, 'heading', '{"id":"conclusion","text":"The trail, digested"}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 27, 'paragraph', '{"text":"Gorpcore had a viral name, a peak-hype stretch, and a long tail. The name will age. The garments will not disappear, because they were never only a meme. Waterproofing, trail geometry and outdoor patterning solved real problems, then proved useful as fashion because they looked like they meant it. Wear the parts that still work. Leave the cosplay on the mountain — or, better, take the actual jacket there once in a while. Function looks better when it has somewhere to go."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 28, 'reference', '{"blockType":"callout","variant":"key-idea","text":"If the piece would still make sense in bad weather, it is gorpcore with a spine. If it only makes sense in a photo dump, it is already nostalgia."}'::jsonb
from public.library_resources where slug = 'outside-the-box-gorpcore';

insert into public.library_resources (
  id, slug, title, dek, subject_category, continent, difficulty,
  author_handle, status, resource_kind, language, country, region,
  published_at, read_time_minutes, tags, featured, min_access_tier,
  seo_meta_title, seo_meta_description, seo_og_title, seo_og_description,
  seo_canonical_path, cover_art_key, cover_label
) values (
  'd9e36b8c-4e13-4f55-9c92-33eaf2f6c303',
  'fashion-meets-gaming',
  'Respawn Your Fit: How Gaming Is Leveling Up Streetwear',
  'Esports kits, avatar skins and verified house collabs — from Louis Vuitton × League of Legends to Balenciaga × Fortnite — are teaching a generation to treat outfits like loadouts.',
  'fashion-gaming',
  'global',
  'intermediate',
  'gvrze-studio',
  'published',
  'article',
  'English',
  null,
  null,
  '2026-12-21 10:00:00+00',
  7,
  array['gaming', 'esports', 'digital-fashion', 'collaborations', 'streetwear'],
  false,
  null,
  'Respawn Your Fit: How Gaming Is Leveling Up Streetwear — GVRZE Library',
  'Esports kits, avatar skins and verified house collabs — from Louis Vuitton × League of Legends to Balenciaga × Fortnite — are teaching a generation to treat outfits like loadouts.',
  'Respawn Your Fit: How Gaming Is Leveling Up Streetwear — GVRZE Library',
  'Esports kits, avatar skins and verified house collabs — from Louis Vuitton × League of Legends to Balenciaga × Fortnite — are teaching a generation to treat outfits like loadouts.',
  '/geolibrary/article/fashion-meets-gaming',
  '/assets/geolibrary/articles/fashion-meets-gaming.jpg',
  'Respawn Your Fit: How Gaming Is Leveling Up Streetwear'
) on conflict (slug) do update set
  title = excluded.title,
  dek = excluded.dek,
  subject_category = excluded.subject_category,
  continent = excluded.continent,
  difficulty = excluded.difficulty,
  author_handle = excluded.author_handle,
  status = excluded.status,
  published_at = excluded.published_at,
  read_time_minutes = excluded.read_time_minutes,
  tags = excluded.tags,
  min_access_tier = excluded.min_access_tier,
  seo_meta_title = excluded.seo_meta_title,
  seo_meta_description = excluded.seo_meta_description,
  seo_og_title = excluded.seo_og_title,
  seo_og_description = excluded.seo_og_description,
  seo_canonical_path = excluded.seo_canonical_path,
  cover_art_key = excluded.cover_art_key,
  cover_label = excluded.cover_label,
  updated_at = now();

insert into public.library_resource_stats (resource_id, view_count, like_count, bookmark_count)
select id, 0, 0, 0 from public.library_resources where slug = 'fashion-meets-gaming'
on conflict (resource_id) do nothing;

delete from public.library_resource_blocks
where resource_id = (select id from public.library_resources where slug = 'fashion-meets-gaming');

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 0, 'paragraph', '{"text":"Gaming stopped being a private hobby the moment it became a public identity. Esports arenas filled stadiums. Streamers turned bedrooms into sets. Fortnite concerts drew audiences that fashion weeks would envy. Once that many people were watching bodies, avatars and logos at the same time, clothing was going to follow. The question is not whether gaming influences streetwear. It already does. The question is how — through merch, through silhouette, through the way a generation treats an outfit like loadout."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 1, 'paragraph', '{"text":"Fashion houses noticed the audience before some streetwear kids admitted they had one. Louis Vuitton partnered with League of Legends around the 2019 World Championship, with Nicolas Ghesquière’s studio producing a capsule that included a travel case and clothes that sat in both a luxury boutique and a game client. In 2021, Balenciaga built a Fortnite collaboration that put the house’s clothes on avatars and dropped physical pieces to match. In 2024, Louis Vuitton and Minecraft — with Pharrell Williams as men’s creative director — treated a blocky sandbox as a luxury set. These are not rumours. They are documented crossovers, and they only happen when the audience is large enough to justify the meeting."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 2, 'heading', '{"id":"beyond-entertainment","text":"Gaming as culture, not just content"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 3, 'paragraph', '{"text":"A game is entertainment. A scene is culture. Esports teams have jerseys, anthems, and city identities. Discord servers have dress codes in the form of profile pictures. Cosplay taught a generation to treat character design as wearable research. None of that requires you to like every title. It requires noticing that millions of people already rehearse identity on a screen, then look for a version of that identity that works on a bus. Streetwear was always good at that translation. It took team kits, band tees and skate decks into daily rotation. Gaming is another source file."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 4, 'image', '{"art":"fashion-gaming-setup","caption":"The bedroom-as-studio: headset, pad, RGB — a set design that leaked into how a generation thinks about personal style.","external_src":"/assets/geolibrary/body/fashion-gaming-setup.jpg","credit":"Pexels"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 5, 'heading', '{"id":"esports-style","text":"Esports, communities, and the jersey effect"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 6, 'paragraph', '{"text":"Look at an official League of Legends Worlds jersey, a Team Spirit or T1 kit, a Valorant Champions piece. The grammar is sportswear: blocked colour, player names, sponsor marks, a silhouette you can move in. Fans wearing those kits to school or to an airport are doing what football supporters did with replica shirts. The difference is the graphic language — UI motifs, ability icons, champion portraits — which reads as streetwear even when the cut is just a polo. Oversized team tees and hoodies then fold back into the same big-fit uniform the rest of the culture is wearing."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 7, 'list', '{"items":["Official team kits function like football jerseys: belonging you can put on.","Streamer merch turns a personality into a graphic tee, for better and worse.","In-game skins train the eye for neon, armour plating, and exaggerated proportion.","Meet-ups and LAN energy make the clothes social, not just digital."]}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 8, 'heading', '{"id":"silhouettes-and-graphics","text":"Graphics, oversized cuts, gaming-inspired clothes"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 9, 'paragraph', '{"text":"Gaming-inspired clothing is not only licensed characters. It is a taste for high-contrast graphics, technical black, and silhouettes that look a little armoured. Cyberpunk as a visual system — think the 2019 trailer cycle for Cyberpunk 2077, or older anime such as Akira and Ghost in the Shell — already lived in streetwear: utility vests, cargo stacking, neon against nylon. Game UIs added another layer: HUD lines, pixel type, health-bar humour. The best pieces use that language sparingly. The worst print a whole ability kit on a polyester hoodie and call it a collab."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 10, 'image', '{"art":"fashion-neon-street","caption":"Night-city light is the shared backdrop of cyberpunk games and a certain kind of streetwear photography.","external_src":"/assets/geolibrary/body/fashion-neon-street.jpg","credit":"Pexels"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 11, 'heading', '{"id":"verified-collabs","text":"Collabs that actually happened"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 12, 'paragraph', '{"text":"Stick to what can be checked. Louis Vuitton × League of Legends (2019 Worlds, later capsules) put a luxury house inside a Riot title and a physical collection at once. Balenciaga × Fortnite (2021) made the avatar a mannequin. Adidas has run Pokémon collections. Nike’s PlayStation sneakers — including Paul George’s PG series with DualShock-inspired details — treated a console as a design brief. Animal Crossing: New Horizons collided with Gucci during the 2020 lockdowns, when the game was already a social space. Minecraft × Louis Vuitton (2024) extended the luxury-meets-sandbox logic. If a caption on Instagram claims a secret Supreme × Nintendo drop, wait for the house to say so."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 13, 'facts', '{"title":"Documented crossovers","facts":[{"label":"LV × League of Legends","value":"2019 Worlds capsule under Nicolas Ghesquière"},{"label":"Balenciaga × Fortnite","value":"2021 avatar collection plus physical pieces"},{"label":"Minecraft × Louis Vuitton","value":"2024, Pharrell-era men''s creative direction"},{"label":"Nike × PlayStation","value":"Sneaker briefs drawing on DualShock and console colour"}]}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 14, 'paragraph', '{"text":"Concerts inside games made the crossover visible to people who do not watch esports. Travis Scott’s Astronomical event in Fortnite in 2020, and later in-game shows by other artists, treated a battle-royale map as a stadium. When a fashion house then dresses the avatars, it is not a random mash-up; it is following the crowd into the venue. League of Legends Worlds opening ceremonies have similarly become costume and stage design events in their own right, with champion skins functioning like couture looks for a camera that never leaves the Rift. You do not have to like every title to see the pattern: the biggest stages in youth culture are no longer only physical."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 15, 'heading', '{"id":"digital-fashion","text":"Skins, avatars, and clothes that never arrive in the post"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 16, 'paragraph', '{"text":"Digital fashion is no longer a thought experiment. Fortnite, Roblox and League sell cosmetic identities as a core business. Houses such as The Fabricant have argued for digital-only garments. Nike acquired RTFKT in 2021 to work the sneaker–avatar border, then later wound that experiment down — a reminder that the market is real and unstable. DressX and similar platforms sell looks meant to exist in photos, not wardrobes. For a gamer, this is already intuitive: you pay for a skin because it changes how you are seen. The leap is doing the same thing to a JPEG of yourself. Whether that becomes daily behaviour or stays a niche is still open. The training data is already in the games."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 17, 'paragraph', '{"text":"Avatar customisation is also a design school. Character creators in games such as The Sims, Cyberpunk 2077, and a dozen MMOs teach proportion, colour blocking, and the difference between a silhouette and a sticker. People who have spent years tuning a virtual jacket length know when a real jacket is wrong. That literacy shows up in how younger shoppers talk about fit: they already have the vocabulary. Brands that still explain oversized clothing as if it were a glitch are talking to a previous customer."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 18, 'heading', '{"id":"cyberpunk-street","text":"Cyberpunk, techwear, and the shared night"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 19, 'paragraph', '{"text":"Cyberpunk and streetwear were sharing a wardrobe before any house signed a game. Utility vests, strap systems, and matte black nylon showed up in Japanese street snaps and in games for the same reason: they photograph as future-tense even when the wearer is buying snacks. Techwear labels made that look a product category. Games such as Ghostwire and the Cyberpunk 2077 launch campaign poured more neon into the same outline. The honest crossover is not a logo. It is a night-city uniform: one technical layer, one graphic, shoes that can take a wet pavement. If the outfit needs a headset to make sense, it is cosplay. If it still works with the headset off, the games taught the clothes something worth keeping."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 20, 'heading', '{"id":"next-consumers","text":"The next fashion consumer already has an inventory"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 21, 'paragraph', '{"text":"A generation that grew up customising loadouts does not find a 12-piece drop confusing. They find it familiar. They also have a sharp sense for when a brand is visiting versus when it lives in the scene. Riot’s own merch, independent artists on Redbubble, and small labels that actually play the games will always have a different texture from a luxury house renting a title for a season. Both can be well made. Only one feels like it was built from the inside."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 22, 'reference', '{"blockType":"dualCompare","title":"Screen to street","leftTitle":"In-game","leftItems":["Skins as identity and status","Neon, armour, exaggerated proportion","Seasonal battle-pass drops","Team colours as belonging"],"rightTitle":"On the street","rightItems":["Graphic tees and jerseys as public identity","Utility vests, cargos, technical black","Limited collabs and restocks","Esports kits worn like replica football shirts"]}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 23, 'heading', '{"id":"conclusion","text":"Respawn is a wardrobe instruction"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 24, 'paragraph', '{"text":"Gaming did not “steal” streetwear. It added a new reference library: jerseys, HUDs, night-city colour, and the idea that you can swap a look without swapping a life. The useful outfits treat that library like any other — a graphic here, a silhouette there, a sneaker that looks a bit like a controller without becoming a toy. The rest is merch. Merch is allowed. Just do not confuse it with design. If the piece still works when the logo is covered, the game taught the clothes something. If it only works when the logo is visible, it is fandom, and fandom is a different, perfectly honourable sport."}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 25, 'reference', '{"blockType":"callout","variant":"key-idea","text":"Wear the silhouette and the graphic with the same standard you use on any other tee: would you still put it on if nobody recognised the title?"}'::jsonb
from public.library_resources where slug = 'fashion-meets-gaming';

insert into public.library_resources (
  id, slug, title, dek, subject_category, continent, difficulty,
  author_handle, status, resource_kind, language, country, region,
  published_at, read_time_minutes, tags, featured, min_access_tier,
  seo_meta_title, seo_meta_description, seo_og_title, seo_og_description,
  seo_canonical_path, cover_art_key, cover_label
) values (
  'e0f47c9d-5f24-4066-ad03-44fbe3a7d404',
  'rise-of-indian-streetwear',
  'Made in India, Worn Everywhere: The New Wave of Indian Streetwear',
  'Huemn, NorBlack NorWhite, Almost Gods, VegNonVeg and a generation of independent labels are writing Indian streetwear as a scene — not a souvenir.',
  'indian-streetwear',
  'asia',
  'intermediate',
  'gvrze-studio',
  'published',
  'article',
  'English',
  'India',
  null,
  '2026-12-20 10:00:00+00',
  7,
  array['indian-streetwear', 'huemn', 'mumbai', 'delhi', 'independent-labels'],
  false,
  'basic',
  'Made in India, Worn Everywhere: The New Wave of Indian Streetwear — GVRZE Library',
  'Huemn, NorBlack NorWhite, Almost Gods, VegNonVeg and a generation of independent labels are writing Indian streetwear as a scene — not a souvenir.',
  'Made in India, Worn Everywhere: The New Wave of Indian Streetwear — GVRZE Library',
  'Huemn, NorBlack NorWhite, Almost Gods, VegNonVeg and a generation of independent labels are writing Indian streetwear as a scene — not a souvenir.',
  '/geolibrary/article/rise-of-indian-streetwear',
  '/assets/geolibrary/articles/rise-of-indian-streetwear.jpg',
  'Made in India, Worn Everywhere: The New Wave of Indian Streetwear'
) on conflict (slug) do update set
  title = excluded.title,
  dek = excluded.dek,
  subject_category = excluded.subject_category,
  continent = excluded.continent,
  difficulty = excluded.difficulty,
  author_handle = excluded.author_handle,
  status = excluded.status,
  published_at = excluded.published_at,
  read_time_minutes = excluded.read_time_minutes,
  tags = excluded.tags,
  min_access_tier = excluded.min_access_tier,
  seo_meta_title = excluded.seo_meta_title,
  seo_meta_description = excluded.seo_meta_description,
  seo_og_title = excluded.seo_og_title,
  seo_og_description = excluded.seo_og_description,
  seo_canonical_path = excluded.seo_canonical_path,
  cover_art_key = excluded.cover_art_key,
  cover_label = excluded.cover_label,
  updated_at = now();

insert into public.library_resource_stats (resource_id, view_count, like_count, bookmark_count)
select id, 0, 0, 0 from public.library_resources where slug = 'rise-of-indian-streetwear'
on conflict (resource_id) do nothing;

delete from public.library_resource_blocks
where resource_id = (select id from public.library_resources where slug = 'rise-of-indian-streetwear');

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 0, 'paragraph', '{"text":"Indian streetwear is not a delayed copy of New York in 1994, and it is not a moodboard of palaces and paisley. It is a set of independent labels, city scenes and online communities that have spent the last decade and a half proving you can build a graphic language here — in Delhi, Mumbai, Bengaluru, and a hundred smaller internets — without waiting for a Western stamp. The clothes look like streetwear because the problems are the same: how to be seen in a crowd, how to belong to a music scene, how to make a tee that does not feel like uniform merchandise. The references are local even when the silhouette is global."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 1, 'paragraph', '{"text":"That distinction matters, because coverage of “Indian fashion” still slides too easily toward couture weeks or bridal tropes. Those industries exist and they are serious. They are not this story. This story is Huemn in Delhi, NorBlack NorWhite’s print world, Almost Gods in Mumbai, Urban Monkey’s caps, VegNonVeg’s sneaker culture, Bonkers Corner’s internet-native graphics, Bloni’s material experiments. Named rooms, not a vibe. The next wave is already wearing them on metro platforms and in Discord servers at the same time."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 2, 'heading', '{"id":"how-it-grew","text":"How the scene actually grew"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 3, 'paragraph', '{"text":"Huemn, founded in Delhi in 2012 by Pranav Mishra and Shyma Shetty, is a useful origin point because it treated Indian streetwear as design, not as novelty export. The brand’s shows and campaigns argued that a hoodie could carry the same cultural weight as a more “traditional” garment without quoting either as costume. NorBlack NorWhite, started by Sandeep Alawadi and Mriga Kapadiya, built a different lane: art-led prints and community, with one foot in Mumbai and another in a global indie circuit. These were not the only beginnings, but they are checkable ones. They also predate the moment when every campus had a drop-culture group chat."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 4, 'paragraph', '{"text":"Sneaker culture gave the clothes a hangout. VegNonVeg, which opened in Delhi in 2015, became a physical node — a place where limited shoes, tees and conversation occupied the same room. Urban Monkey, founded in Mumbai in 2012, turned caps and accessories into a youth default. Online, The Souled Store industrialised licensed pop-culture graphics for a mass audience; that is a different business from independent design, but it trained a huge customer base to want character-led tees. By the late 2010s you could see the stack: indie labels, sneaker retail, licensed mass, and Instagram as the showroom."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 5, 'image', '{"art":"fashion-india-street","caption":"A hoodie on a night street — the most ordinary Indian streetwear photograph, and still the most accurate.","external_src":"/assets/geolibrary/body/fashion-india-street.jpg","credit":"Akash Pal Creation / Pexels"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 6, 'heading', '{"id":"youth-culture","text":"Youth culture writes the brief"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 7, 'paragraph', '{"text":"The styling is not mysterious if you listen to the music. Indian hip-hop’s last decade — from Gully Boy’s mainstream splash in 2019 to a much wider independent map in Punjabi, Tamil, Hindi and English — gave streetwear a soundtrack and a set of regional accents. Skate crews in Mumbai and Bengaluru needed durable cloth and documented it. Sneaker groups treated restocks like sports. College fests became unofficial lookbooks. None of this requires a statistic about “the size of the market.” It requires eyes. You can see the clothes in the crowd."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 8, 'list', '{"items":["Hip-hop and indie scenes made graphic tees a public language, not only a tourist product.","Skate and sneaker groups demanded cloth that could be worn hard.","Campus and metro styling mixed oversized silhouettes with local jewellery, sandals, and tailoring leftovers.","The internet collapsed city scenes into one feed without erasing the cities."]}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 9, 'heading', '{"id":"labels","text":"Independent labels, not a single aesthetic"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 10, 'paragraph', '{"text":"Almost Gods built a Mumbai-facing mythos — dark, graphic, a little cinematic. Bonkers Corner leaned into loud, internet-native humour and dropped like a content company that also sews. Bloni, under Akshat Bansal, sits closer to experimental material and tech-leaning fashion than to a basic boxy tee, which is useful: a healthy scene needs more than one silhouette. Antar-Agni, designed by Ujjawal Dubey, is not a streetwear label in the hoodie sense, but its language of drape and Indian construction has influenced how younger designers think about volume. Put those names in one paragraph and the point is obvious. There is no single “Indian streetwear look.” There is a field."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 11, 'image', '{"art":"fashion-india-youth","caption":"Street casting against a painted wall — Hindi in the frame, contemporary cut on the body.","external_src":"/assets/geolibrary/body/fashion-india-youth.jpg","credit":"Harsh Raj Gond / Pexels"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 12, 'facts', '{"title":"Names you can verify","facts":[{"label":"Huemn","value":"Delhi, 2012 — Pranav Mishra and Shyma Shetty"},{"label":"NorBlack NorWhite","value":"Sandeep Alawadi and Mriga Kapadiya, art-led prints"},{"label":"VegNonVeg","value":"Delhi sneaker and street culture space, opened 2015"},{"label":"Urban Monkey","value":"Mumbai, 2012 — caps and youth accessories"}]}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 13, 'heading', '{"id":"graphics","text":"Type, graphics, and not quoting a temple as a logo"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 14, 'paragraph', '{"text":"The strongest Indian street graphics do not treat the country as a sticker pack. They treat language as material: Devanagari and other scripts used as type, not as exotic texture; film stills and gully posters; cricket kits sampled the way American streetwear sampled college football; jokes that only work if you have been in the group chat. Huemn and Almost Gods, in different registers, showed that you can be specific without being a souvenir. The lazy version — a random god motif on a cheap fleece — still exists. It is easy to spot because it is trying to sell India to someone who is not in the room."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 15, 'paragraph', '{"text":"Global references are in the mix on purpose. A Delhi brand can love Arc’teryx and still print a line in Hindi. A Bengaluru skater can wear Dickies and a local graphic on the same day. That is not confusion. That is how youth culture works in a connected country. The test is whether the local layer is doing any work. If you cover the logo and the garment could have been made anywhere, the brief is unfinished."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 16, 'heading', '{"id":"local-global","text":"Local creativity, global silhouette"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 17, 'paragraph', '{"text":"The oversized tee and the wide cargo arrived here the same way they arrived everywhere: through the internet, through travel, through luxury images, through Korean and Japanese street photography as much as through New York. Indian labels then had to solve Indian production — mills, embroidery clusters, dyeing, quality control, the gap between a sample and a thousand-piece run. That industrial reality is the unglamorous half of the story. A beautiful campaign does not ship sizes. The brands that last are the ones that treat factories as collaborators, not as a hidden cost."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 18, 'reference', '{"blockType":"dualCompare","title":"Two temptations","leftTitle":"Costume","leftItems":["Random heritage motifs as stickers","One silhouette copied from a US lookbook","Campaigns shot only for export","No size or climate honesty"],"rightTitle":"Scene","rightItems":["Type and jokes that need local context","Silhouettes adapted to heat, transit, and real bodies","Casting from the cities that wear the clothes","Production that can repeat a drop without falling apart"]}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 19, 'paragraph', '{"text":"Music is the other factory. Independent hip-hop in Indian languages did not need a fashion week to put oversized tees on a stage. Videos, cyphers and campus shows did that work. The clothes in those frames are often a mix: a local graphic, a global sneaker, jewellery that did not come from a streetwear lookbook. That mix is the actual Indian uniform. Brands that photograph only in empty studios miss it. Brands that cast the same cities they sell to — Delhi winter, Mumbai humidity, Bengaluru nightlife — tend to make pieces people keep."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 20, 'heading', '{"id":"pressure","text":"Opportunities, and the boring problems"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 21, 'paragraph', '{"text":"The opportunity is obvious: a young audience that already understands drops, a craft base that can embroider and dye at a level most countries would hire, and cities dense enough to make a scene visible. The problems are also obvious, and they are not romantic. Quality control across small runs. Copying. Payment and return logistics. The gravitational pull of licensed cartoon tees, which pay the bills and flatten the design conversation. Climate — a 400gsm hoodie is a different product in Chennai than in Delhi winter. Anyone selling a single “India hoodie” as a year-round uniform has not left the studio."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 22, 'paragraph', '{"text":"Copying is the tax every visible graphic pays. A drop that travels on Instagram will be cloned in a week in a different fabric. Independent labels cannot out-lawyer every stall. They can out-fit, out-cotton, and out-community. That is not a slogan. It is why some names survive a bad season and others vanish after a viral reel. The customer who returns is buying a cut they trust, not a screenshot. For a scene still young in retail terms, that trust is the actual moat — more than a campaign filmed to look like Brooklyn."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 23, 'heading', '{"id":"where-next","text":"Where it could go next"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 24, 'paragraph', '{"text":"The next chapter is less likely to be one breakout name that “makes it abroad” and more likely to be a thicker middle: better cuts, better cotton, more regional language, fewer souvenir graphics. Export will happen — it already does — but a scene that only feels successful when Paris notices it is still asking for permission. The more interesting metric is whether a teenager in Pune or Kochi can find a tee that feels like it was made for their street, at a price that is not a luxury joke, in a size that fits. Streetwear that cannot pass that test is just content."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 25, 'quote', '{"text":"Made in India is a production line. Worn everywhere is a design argument. The clothes have to win both.","attribution":"GVRZE Studio"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 26, 'heading', '{"id":"conclusion","text":"Stay in the room"}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 27, 'paragraph', '{"text":"Indian streetwear does not need a myth of sudden explosion. It needs the thing it already has: independent labels, sneaker rooms, music, and people who will argue about a graphic on a Tuesday. Wear the local tee with the global jean. Ignore the souvenir. Support the boring parts — fit, fabric, factories — because that is how a scene becomes an industry without becoming generic. The culture is not coming. It is already on the platform, waiting for the metro, in a hoodie that did not need to explain itself."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

insert into public.library_resource_blocks (id, resource_id, position, kind, payload)
select gen_random_uuid(), id, 28, 'reference', '{"blockType":"callout","variant":"key-idea","text":"If the graphic still makes sense when you hide the word India, the designer was making clothes. If it does not, they were making a postcard."}'::jsonb
from public.library_resources where slug = 'rise-of-indian-streetwear';

NOTIFY pgrst, 'reload schema';
