-- Expand Draw & Guess / GeoSus category enums beyond geography & space.
-- New values are added in their own migration so later seeds can use them
-- after this transaction commits (Postgres enum visibility).

do $$ begin
  alter type public.draw_word_category add value 'everyday_objects';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.draw_word_category add value 'food_drinks';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.draw_word_category add value 'animals_nature';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.draw_word_category add value 'entertainment_pop';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.draw_word_category add value 'lifestyle_activities';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.draw_word_category add value 'professions_people';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.draw_word_category add value 'technology_gaming';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.draw_word_category add value 'funny_concepts';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'everyday_objects';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'food_drinks';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'animals_nature';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'entertainment_pop';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'lifestyle_activities';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'professions_people';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'technology_gaming';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'funny_concepts';
exception when duplicate_object then null; end $$;
