-- Corrective migration: quiz answer leakage fixes (v1 failed on lateral UPDATE syntax).

begin;

update public.quiz_questions
set
  prompt = 'Which flag belongs to ' || trim(both ' .' from substring(prompt from '(?i)(?:select the flag of|which of these is the flag of)\s+(.+)$')) || '?',
  media = null
where type = 'image'
  and media is not null
  and (
    prompt ~* '^select the flag of '
    or prompt ~* '^which of these is the flag of '
  );

update public.quiz_questions qq
set media = null
where qq.type = 'image'
  and qq.media is not null
  and (qq.media->>'kind') = 'flag'
  and exists (
    select 1
    from jsonb_array_elements(qq.options) opt
    where opt->>'id' = qq.answer_id
      and coalesce(opt->>'glyph', '') <> ''
      and opt->>'glyph' = qq.media->>'glyph'
  );

update public.quiz_questions
set
  type = 'single',
  options = (
    select coalesce(jsonb_agg(jsonb_build_object('id', opt->>'id', 'label', opt->>'label')), '[]'::jsonb)
    from jsonb_array_elements(options) opt
  )
where type = 'image'
  and media is not null
  and (media->>'kind') = 'flag'
  and options is not null
  and jsonb_array_length(options) > 0
  and (
    prompt ~* 'which country.*(flies|represents|this flag)'
    or prompt ~* 'this flag belongs to which country'
    or prompt ~* '^which country flies this flag'
  )
  and exists (
    select 1
    from jsonb_array_elements(options) opt
    where coalesce(opt->>'glyph', '') <> ''
  );

update public.quiz_questions
set
  prompt = 'Which flag belongs to Ireland?',
  media = null
where type = 'image'
  and prompt ~* '^which flag is ireland';

commit;

notify pgrst, 'reload schema';