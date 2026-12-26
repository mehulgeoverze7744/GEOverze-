-- Fix quiz questions where clue media or prompts reveal the answer before submission.
-- FORMAT A: country ID from one clue flag → single choice with text options.
-- FORMAT B: pick a flag → image choice with no clue media.

begin;

-- B: "Select the flag of …" / "Which of these is the flag of …" → drop clue media, normalize prompt.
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

-- B: named flag in prompt while clue flag matches the correct option glyph.
update public.quiz_questions qq
set media = null
from lateral (
  select opt->>'glyph' as glyph
  from jsonb_array_elements(qq.options) opt
  where opt->>'id' = qq.answer_id
  limit 1
) correct
where qq.type = 'image'
  and qq.media is not null
  and (qq.media->>'kind') = 'flag'
  and correct.glyph is not null
  and correct.glyph = qq.media->>'glyph';

-- A: country identification with flag tiles → single choice (text labels only).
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

-- Ireland vs Italy: keep image tiles but remove clue that shows Ireland.
update public.quiz_questions
set
  prompt = 'Which flag belongs to Ireland?',
  media = null
where type = 'image'
  and prompt ~* '^which flag is ireland';

commit;

notify pgrst, 'reload schema';