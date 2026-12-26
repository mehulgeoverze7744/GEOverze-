-- Temporarily suspend hard / elite / cryptic geography quizzes from active play.
-- Data, scores, and is_published are unchanged. Re-enable via play_enabled + reason reset.

alter table public.quizzes
  add column if not exists play_enabled boolean not null default true;

alter table public.quizzes
  add column if not exists play_suspended_reason text;

comment on column public.quizzes.play_enabled is
  'When false, quiz is hidden from discovery and blocked for new solo/PvP/multiplayer sessions.';
comment on column public.quizzes.play_suspended_reason is
  'Optional marker for temporary suspension batches (e.g. temp_hard_elite_cryptic_2026).';

create index if not exists quizzes_published_play_enabled_idx
  on public.quizzes (is_published, play_enabled)
  where is_published = true;

create or replace function public.quiz_matches_play_suspension(
  _id text,
  _title text,
  _difficulty text
)
returns boolean
language sql
immutable
as $$
  select
    _id = any (array[
      'q-borderline-genius',
      'q-cartographers-gauntlet',
      'q-enclave-enigma',
      'q-microstate-mastermind',
      'q-latitude-longitude-elite',
      'q-the-final-atlas'
    ]::text[])
    or btrim(coalesce(_difficulty, '')) = 'Expert'
    or _id ~* '(elite|cryptic|cryptograph|cryptogram)'
    or _title ~* '(elite|cryptic|cryptograph|cryptogram)'
  or (
    btrim(coalesce(_difficulty, '')) in ('Hard', 'Expert')
    and (
      _id ~* '(coordinate|latitude|longitude)'
      or _title ~* '(coordinate|latitude|longitude)'
    )
  )
  or (
    btrim(coalesce(_difficulty, '')) = 'Hard'
    and (
      _id ~* '(obscure|mastermind|enigma|borderline|gauntlet)'
      or _title ~* '(obscure|mastermind|enigma|borderline|gauntlet)'
    )
  );
$$;

update public.quizzes q
set
  play_enabled = false,
  play_suspended_reason = 'temp_hard_elite_cryptic_2026'
where public.quiz_matches_play_suspension(q.id, q.title, q.difficulty);

create or replace function public.quiz_user_can_access_quiz(
  _quiz_id text,
  _user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select exists (
    select 1
    from public.quizzes q
    where q.id = _quiz_id
      and q.is_published
      and coalesce(q.play_enabled, true)
      and (
        q.min_access_tier is null
        or (
          _user_id is not null
          and public.library_tier_rank(public.resolve_user_subscription_tier(_user_id))
              >= public.library_tier_rank(q.min_access_tier)
        )
      )
  );
$$;

create or replace function public.assign_random_quiz(
  p_category_id text,
  p_difficulty text
)
returns jsonb
language plpgsql
volatile
security invoker
set search_path = public, pg_temp
as $$
declare
  v_category text;
  v_requested text;
  v_difficulty text;
  v_quiz_id text;
begin
  v_category := lower(btrim(coalesce(p_category_id, '')));
  v_requested := lower(btrim(coalesce(p_difficulty, '')));

  if v_category = '' or v_category !~ '^[a-z0-9-]+$' then
    return jsonb_build_object('ok', false, 'code', 'invalid_category');
  end if;

  if v_requested = 'adaptive' then
    v_difficulty := 'Adaptive';
  elsif v_requested in ('easy', 'medium', 'hard', 'expert') then
    v_difficulty := initcap(v_requested);
  else
    return jsonb_build_object('ok', false, 'code', 'invalid_difficulty');
  end if;

  if not exists (
    select 1
    from public.quizzes q
    where q.is_published
      and coalesce(q.play_enabled, true)
      and q.category_id = v_category
  ) then
    return jsonb_build_object('ok', false, 'code', 'unknown_category');
  end if;

  if v_difficulty = 'Adaptive' then
    select q.difficulty
      into v_difficulty
    from public.quizzes q
    where q.is_published
      and coalesce(q.play_enabled, true)
      and q.category_id = v_category
      and q.difficulty in ('Easy', 'Medium', 'Hard', 'Expert')
      and exists (
        select 1
        from public.quiz_questions qq
        where qq.quiz_id = q.id
      )
    group by q.difficulty
    order by random()
    limit 1;

    if v_difficulty is null then
      return jsonb_build_object('ok', false, 'code', 'none_eligible');
    end if;
  end if;

  select q.id
    into v_quiz_id
  from public.quizzes q
  where q.is_published
    and coalesce(q.play_enabled, true)
    and q.category_id = v_category
    and q.difficulty = v_difficulty
    and exists (
      select 1
      from public.quiz_questions qq
      where qq.quiz_id = q.id
    )
  order by random()
  limit 1;

  if v_quiz_id is null then
    return jsonb_build_object(
      'ok', false,
      'code', 'none_eligible',
      'difficulty', v_difficulty
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'quiz_id', v_quiz_id,
    'category_id', v_category,
    'difficulty', v_difficulty
  );
end;
$$;

-- Re-create room RPC checks (inherit play_enabled via quiz_user_can_access + explicit guard).
create or replace function public.create_pvp_room(_quiz_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_quiz public.quizzes%rowtype;
  v_room public.pvp_rooms%rowtype;
  v_code text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if _quiz_id is null or trim(_quiz_id) = '' then raise exception 'quiz_id must be non-empty'; end if;
  perform public.assert_quiz_quota_available(v_uid, 'pvp');
  if not public.quiz_user_can_access_quiz(_quiz_id, v_uid) then
    raise exception 'QUIZ_LOCKED:pro' using hint = 'This atlas or question pack requires Pro.';
  end if;
  select * into v_quiz from public.quizzes where id = _quiz_id;
  if not found then raise exception 'Quiz not found: %', _quiz_id; end if;
  if not v_quiz.is_published then raise exception 'Quiz is not published: %', _quiz_id; end if;
  if not coalesce(v_quiz.play_enabled, true) then
    raise exception 'Quiz is temporarily unavailable: %', _quiz_id;
  end if;
  v_code := public.generate_pvp_room_code();
  insert into public.pvp_rooms (room_code, host_user_id, quiz_id, status, max_players, room_mode, min_players)
  values (v_code, v_uid, _quiz_id, 'waiting', 2, 'pvp', 2)
  returning * into v_room;
  insert into public.pvp_participants (room_id, user_id, is_ready) values (v_room.id, v_uid, false);
  return public.build_pvp_room_state(v_room.id);
end;
$function$;

create or replace function public.create_multiplayer_room(_quiz_id text, _max_players smallint)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_quiz public.quizzes%rowtype;
  v_room public.pvp_rooms%rowtype;
  v_code text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if _quiz_id is null or trim(_quiz_id) = '' then raise exception 'quiz_id must be non-empty'; end if;
  if _max_players is null or _max_players < 4 or _max_players > 16 then
    raise exception 'max_players must be between 4 and 16';
  end if;
  perform public.assert_quiz_quota_available(v_uid, 'multiplayer');
  if not public.quiz_user_can_access_quiz(_quiz_id, v_uid) then
    raise exception 'QUIZ_LOCKED:pro' using hint = 'This atlas or question pack requires Pro.';
  end if;
  select * into v_quiz from public.quizzes where id = _quiz_id;
  if not found then raise exception 'Quiz not found: %', _quiz_id; end if;
  if not v_quiz.is_published then raise exception 'Quiz is not published: %', _quiz_id; end if;
  if not coalesce(v_quiz.play_enabled, true) then
    raise exception 'Quiz is temporarily unavailable: %', _quiz_id;
  end if;
  v_code := public.generate_pvp_room_code();
  insert into public.pvp_rooms (room_code, host_user_id, quiz_id, status, room_mode, min_players, max_players)
  values (v_code, v_uid, _quiz_id, 'waiting', 'multiplayer', 3, _max_players)
  returning * into v_room;
  insert into public.pvp_participants (room_id, user_id, is_ready) values (v_room.id, v_uid, false);
  return public.build_multiplayer_room_state(v_room.id);
end;
$function$;

-- Production note: Geoverze Production (ref hcxifkgzugxqijttmpzc) received this migration on 2026-12-26
-- after the app shipped play_enabled queries without the column applied remotely.