-- Global competitive match scoring: lifeline-aware server grading, draw-safe score display,
-- first-finisher multiplayer/PvP completion credits (atomic), tied ranking for multiplayer.

alter table public.pvp_rooms
  add column if not exists first_finisher_user_id uuid references auth.users (id) on delete set null;

alter table public.pvp_rooms
  add column if not exists first_finished_at timestamptz;

comment on column public.pvp_rooms.first_finisher_user_id is
  'First player to successfully submit for this match (server time). Receives completion credits.';

create or replace function public.claim_match_first_finisher(_room_id uuid, _user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if _room_id is null or _user_id is null then
    return false;
  end if;

  update public.pvp_rooms
  set
    first_finisher_user_id = _user_id,
    first_finished_at      = now()
  where id = _room_id
    and room_mode in ('pvp'::public.room_mode, 'multiplayer'::public.room_mode)
    and first_finisher_user_id is null;

  return found;
end;
$$;

revoke all on function public.claim_match_first_finisher(uuid, uuid) from public, anon;

create or replace function public.multiplayer_completion_credit_amount()
returns integer
language sql
immutable
set search_path = public
as $$
  select 5;
$$;

comment on function public.multiplayer_completion_credit_amount() is
  'Credits for the first player to complete a multiplayer quiz match (formerly 1st-place placement).';

create or replace function public.grade_typed_lifeline_pick(
  p_accepted  text[],
  p_picked    text,
  p_options   jsonb
)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_label text;
  v_opt   jsonb;
begin
  if p_picked is null or btrim(p_picked) = '' then
    return false;
  end if;
  if p_options is null or jsonb_typeof(p_options) <> 'array' then
    return false;
  end if;

  v_label := null;
  for v_opt in select value from jsonb_array_elements(p_options) loop
    if v_opt->>'id' = p_picked then
      v_label := v_opt->>'label';
      exit;
    end if;
  end loop;

  if v_label is null then
    return false;
  end if;

  return public.grade_quiz_answer(
    'typed'::public.question_type,
    null,
    null,
    null,
    p_accepted,
    jsonb_build_array(v_label),
    false
  );
end;
$$;

revoke all on function public.grade_typed_lifeline_pick(text[], text, jsonb) from public, anon;

create or replace function public.grade_lifeline_mc_pick(
  p_correct_option_id text,
  p_picked            text,
  p_options           jsonb
)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_label text;
  v_opt   jsonb;
begin
  if p_picked is null or btrim(p_picked) = '' or p_correct_option_id is null then
    return false;
  end if;
  if p_picked = p_correct_option_id then
    return true;
  end if;
  if p_options is null or jsonb_typeof(p_options) <> 'array' then
    return false;
  end if;

  v_label := null;
  for v_opt in select value from jsonb_array_elements(p_options) loop
    if v_opt->>'id' = p_picked then
      v_label := v_opt->>'label';
      exit;
    end if;
  end loop;

  if v_label is null then
    return false;
  end if;

  for v_opt in select value from jsonb_array_elements(p_options) loop
    if (v_opt->>'id') = p_correct_option_id
       and public.normalize_typed_answer(v_opt->>'label')
           = public.normalize_typed_answer(v_label) then
      return true;
    end if;
  end loop;

  return false;
end;
$$;

revoke all on function public.grade_lifeline_mc_pick(text, text, jsonb) from public, anon;

create or replace function public.grade_single_image_text_pick(
  p_options     jsonb,
  p_answer_id   text,
  p_picked      text
)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_norm  text;
  v_opt   jsonb;
begin
  if p_picked is null or btrim(p_picked) = '' or p_answer_id is null then
    return false;
  end if;
  if p_picked = p_answer_id then
    return true;
  end if;
  if p_options is null or jsonb_typeof(p_options) <> 'array' then
    return false;
  end if;

  v_norm := public.normalize_typed_answer(p_picked);
  if v_norm = '' then
    return false;
  end if;

  for v_opt in select value from jsonb_array_elements(p_options) loop
    if (v_opt->>'id') = p_answer_id
       and public.normalize_typed_answer(v_opt->>'label') = v_norm then
      return true;
    end if;
  end loop;

  return false;
end;
$$;

revoke all on function public.grade_single_image_text_pick(jsonb, text, text) from public, anon;

drop function if exists public.grade_quiz_submission(text, jsonb, integer, boolean);

create or replace function public.grade_quiz_submission(
  _quiz_id            text,
  _answers            jsonb,
  _duration_ms        integer,
  _enforce_duration   boolean default true,
  _attempt_id         uuid default null,
  _grading_user_id    uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quiz           public.quizzes%rowtype;
  v_question       record;
  v_answer_elem    record;
  v_has_answer     boolean;
  v_sub_skipped    boolean;
  v_sub_value      jsonb;
  v_correct        smallint := 0;
  v_total          smallint := 0;
  v_best_streak    smallint := 0;
  v_current_streak smallint := 0;
  v_score          integer;
  v_is_correct     boolean;
  v_lifeline_opts  jsonb;
begin
  if _quiz_id is null or trim(_quiz_id) = '' then
    raise exception 'quiz_id must be non-empty';
  end if;

  if _answers is null or jsonb_typeof(_answers) <> 'array' then
    raise exception 'answers must be a JSON array';
  end if;

  select * into v_quiz from public.quizzes where id = _quiz_id;
  if not found then
    raise exception 'Quiz not found: %', _quiz_id;
  end if;

  if not v_quiz.is_published then
    raise exception 'Quiz is not published: %', _quiz_id;
  end if;

  create temp table _answer_map (
    question_id uuid primary key,
    skipped     boolean not null default false,
    value       jsonb
  ) on commit drop;

  for v_answer_elem in
    select value as elem from jsonb_array_elements(_answers) as value
  loop
    if v_answer_elem.elem->>'question_id' is null then
      raise exception 'Each answer entry must include question_id';
    end if;

    begin
      insert into _answer_map (question_id, skipped, value)
      values (
        (v_answer_elem.elem->>'question_id')::uuid,
        coalesce((v_answer_elem.elem->>'skipped')::boolean, false),
        v_answer_elem.elem->'value'
      );
    exception
      when invalid_text_representation then
        raise exception 'Invalid question_id: %', v_answer_elem.elem->>'question_id';
      when unique_violation then
        raise exception 'Duplicate question_id in answers payload: %', v_answer_elem.elem->>'question_id';
    end;
  end loop;

  if exists (
    select 1
    from _answer_map am
    where not exists (
      select 1
      from public.quiz_questions qq
      where qq.id = am.question_id and qq.quiz_id = _quiz_id
    )
  ) then
    raise exception 'answers contain question_id not belonging to quiz %', _quiz_id;
  end if;

  for v_question in
    select qq.id, qq.type, qq.answer_id, qq.answer_ids, qq.answer_bool, qq.accepted, qq.options
    from public.quiz_questions qq
    where qq.quiz_id = _quiz_id
      and qq.type in ('single', 'multiple', 'boolean', 'typed', 'image', 'map')
    order by qq.position
  loop
    v_total := v_total + 1;

    select am.skipped, am.value
    into v_sub_skipped, v_sub_value
    from _answer_map am
    where am.question_id = v_question.id;

    v_has_answer := found;

    v_is_correct := public.grade_quiz_answer(
      v_question.type,
      v_question.answer_id,
      v_question.answer_ids,
      v_question.answer_bool,
      v_question.accepted,
      v_sub_value,
      case when not v_has_answer then true else v_sub_skipped end
    );

    if not v_is_correct
       and v_question.type in ('single', 'image')
       and v_sub_value is not null
       and not (case when not v_has_answer then true else v_sub_skipped end) then
      v_is_correct := public.grade_single_image_text_pick(
        v_question.options,
        v_question.answer_id,
        v_sub_value->>0
      );
    end if;

    if not v_is_correct
       and v_question.type in ('single', 'image', 'typed')
       and _attempt_id is not null
       and _grading_user_id is not null
       and v_sub_value is not null then
      select qla.revealed_options
      into v_lifeline_opts
      from public.quiz_lifeline_activations qla
      where qla.user_id = _grading_user_id
        and qla.attempt_id = _attempt_id
        and qla.question_id = v_question.id;

      if found then
        if v_question.type = 'typed' then
          v_is_correct := public.grade_typed_lifeline_pick(
            v_question.accepted,
            v_sub_value->>0,
            v_lifeline_opts
          );
        else
          v_is_correct := public.grade_lifeline_mc_pick(
            v_question.answer_id,
            v_sub_value->>0,
            v_lifeline_opts
          );
        end if;
      end if;
    end if;

    if v_is_correct then
      v_correct := v_correct + 1;
      v_current_streak := v_current_streak + 1;
      v_best_streak := greatest(v_best_streak, v_current_streak);
    else
      v_current_streak := 0;
    end if;
  end loop;

  if v_total <= 0 or v_total > 100 then
    raise exception 'Gradable question count must be between 1 and 100, got %', v_total;
  end if;

  if _enforce_duration and _duration_ms < v_total * 200 then
    raise exception
      'Submission rejected: duration_ms (%) is implausibly short for % gradable questions',
      _duration_ms, v_total;
  end if;

  v_score := (v_correct::integer * 100) + (v_best_streak::integer * 25);

  return jsonb_build_object(
    'correct', v_correct,
    'total', v_total,
    'score', v_score,
    'best_streak', v_best_streak
  );
end;
$$;

revoke all on function public.grade_quiz_submission(text, jsonb, integer, boolean, uuid, uuid)
  from public, anon;

-- Patch submit RPCs: lifeline-aware grading + atomic first-finisher claim.
create or replace function public.submit_pvp_attempt(
  _room_id     uuid,
  _attempt_id  uuid,
  _duration_ms integer,
  _answers     jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid          uuid := auth.uid();
  v_room         public.pvp_rooms%rowtype;
  v_participant  public.pvp_participants%rowtype;
  v_graded       jsonb;
  v_correct      smallint;
  v_total        smallint;
  v_score        integer;
  v_best_streak  smallint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'pvp'::public.room_mode then raise exception 'Not a PvP room'; end if;
  if v_room.status <> 'playing' then raise exception 'Room is not in progress'; end if;

  select * into v_participant
  from public.pvp_participants
  where room_id = _room_id and user_id = v_uid
  for update;

  if v_participant.submitted_at is not null then
    if v_participant.attempt_id = _attempt_id then
      return jsonb_build_object(
        'correct', v_participant.correct, 'total', v_participant.total,
        'score', v_participant.score, 'best_streak', v_participant.best_streak,
        'duplicate', true, 'room_state', public.build_pvp_room_state(_room_id)
      );
    end if;
    raise exception 'Already submitted for this match';
  end if;

  v_graded := public.grade_quiz_submission(
    v_room.quiz_id, _answers, _duration_ms, true, _attempt_id, v_uid
  );

  v_correct := (v_graded->>'correct')::smallint;
  v_total := (v_graded->>'total')::smallint;
  v_score := (v_graded->>'score')::integer;
  v_best_streak := (v_graded->>'best_streak')::smallint;

  update public.pvp_participants
  set attempt_id = _attempt_id, submitted_at = now(),
      correct = v_correct, total = v_total, score = v_score,
      best_streak = v_best_streak, duration_ms = _duration_ms
  where room_id = _room_id and user_id = v_uid;

  perform public.claim_match_first_finisher(_room_id, v_uid);
  perform public.complete_pvp_match_if_ready(_room_id);

  return jsonb_build_object(
    'correct', v_correct, 'total', v_total, 'score', v_score,
    'best_streak', v_best_streak, 'duplicate', false,
    'room_state', public.build_pvp_room_state(_room_id)
  );
end;
$$;

create or replace function public.submit_multiplayer_attempt(
  _room_id     uuid,
  _attempt_id  uuid,
  _duration_ms integer,
  _answers     jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid          uuid := auth.uid();
  v_room         public.pvp_rooms%rowtype;
  v_participant  public.pvp_participants%rowtype;
  v_graded       jsonb;
  v_correct      smallint;
  v_total        smallint;
  v_score        integer;
  v_best_streak  smallint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    raise exception 'Not a multiplayer room';
  end if;
  if v_room.status <> 'playing' then raise exception 'Room is not in progress'; end if;

  select * into v_participant
  from public.pvp_participants
  where room_id = _room_id and user_id = v_uid
  for update;

  if v_participant.submitted_at is not null then
    if v_participant.attempt_id = _attempt_id then
      return jsonb_build_object(
        'correct', v_participant.correct, 'total', v_participant.total,
        'score', v_participant.score, 'best_streak', v_participant.best_streak,
        'duplicate', true, 'room_state', public.build_multiplayer_room_state(_room_id)
      );
    end if;
    raise exception 'Already submitted for this match';
  end if;

  v_graded := public.grade_quiz_submission(
    v_room.quiz_id, _answers, _duration_ms, true, _attempt_id, v_uid
  );

  v_correct := (v_graded->>'correct')::smallint;
  v_total := (v_graded->>'total')::smallint;
  v_score := (v_graded->>'score')::integer;
  v_best_streak := (v_graded->>'best_streak')::smallint;

  update public.pvp_participants
  set attempt_id = _attempt_id, submitted_at = now(),
      correct = v_correct, total = v_total, score = v_score,
      best_streak = v_best_streak, duration_ms = _duration_ms
  where room_id = _room_id and user_id = v_uid;

  insert into public.quiz_attempts (
    attempt_id, user_id, quiz_id, mode, score,
    correct, total, best_streak, xp_earned, credits_earned, duration_ms
  ) values (
    _attempt_id, v_uid, v_room.quiz_id, 'multiplayer',
    v_score, v_correct, v_total, v_best_streak, 0, 0, _duration_ms
  ) on conflict (attempt_id) do nothing;

  perform public.claim_match_first_finisher(_room_id, v_uid);
  perform public.complete_multiplayer_match_if_ready(_room_id);

  return jsonb_build_object(
    'correct', v_correct, 'total', v_total, 'score', v_score,
    'best_streak', v_best_streak, 'duplicate', false,
    'room_state', public.build_multiplayer_room_state(_room_id)
  );
end;
$$;

revoke all on function public.submit_pvp_attempt(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.submit_pvp_attempt(uuid, uuid, integer, jsonb) to authenticated;
revoke all on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) to authenticated;

-- Tied scores share finish_rank (draw), not artificial 1st/2nd split.
create or replace function public.finalize_multiplayer_rankings(_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room               public.pvp_rooms%rowtype;
  v_participant_count  integer;
  v_submitted_count    integer;
  v_top_score          integer;
  v_top_count          integer;
begin
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found or v_room.room_mode <> 'multiplayer'::public.room_mode then return; end if;
  if v_room.rankings_finalized_at is not null then return; end if;
  if v_room.status not in ('playing', 'completed') then return; end if;
  if v_room.active_player_count is null then
    raise exception 'active_player_count is required for multiplayer ranking';
  end if;

  select count(*) into v_participant_count from public.pvp_participants where room_id = _room_id;
  if v_participant_count <> v_room.active_player_count then
    raise exception 'Participant count mismatch for multiplayer ranking';
  end if;

  select count(*) into v_submitted_count
  from public.pvp_participants
  where room_id = _room_id and submitted_at is not null;

  if v_submitted_count <> v_room.active_player_count then
    raise exception 'Not all participants have submitted';
  end if;

  update public.pvp_participants pp
  set finish_rank = ranked.rank_value
  from (
    select id,
      rank() over (order by score desc, submitted_at asc)::smallint as rank_value
    from public.pvp_participants
    where room_id = _room_id
  ) ranked
  where pp.id = ranked.id;

  select max(score) into v_top_score from public.pvp_participants where room_id = _room_id;
  select count(*) into v_top_count
  from public.pvp_participants
  where room_id = _room_id and score = v_top_score;

  update public.pvp_rooms
  set
    rankings_finalized_at = now(),
    winner_user_id = case when v_top_count > 1 then null else (
      select user_id from public.pvp_participants
      where room_id = _room_id and score = v_top_score
      order by submitted_at asc limit 1
    ) end
  where id = _room_id and rankings_finalized_at is null;
end;
$$;

revoke all on function public.finalize_multiplayer_rankings(uuid) from public, anon, authenticated;

create or replace function public.complete_pvp_match_if_ready(_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room      public.pvp_rooms%rowtype;
  v_submitted integer;
  v_winner    uuid;
  v_top_score integer;
  v_top_count integer;
begin
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then return; end if;

  if v_room.status = 'completed' then
    if v_room.rewards_settled_at is null then
      perform public.settle_pvp_match_rewards(_room_id);
    end if;
    return;
  end if;

  if v_room.status <> 'playing' then return; end if;

  select count(*) into v_submitted
  from public.pvp_participants
  where room_id = _room_id and submitted_at is not null;

  if v_submitted < v_room.max_players then return; end if;

  select max(score) into v_top_score from public.pvp_participants where room_id = _room_id;
  select count(*) into v_top_count
  from public.pvp_participants
  where room_id = _room_id and score = v_top_score;

  if v_top_count = 1 then
    select user_id into v_winner
    from public.pvp_participants
    where room_id = _room_id and score = v_top_score
    limit 1;
  else
    v_winner := null;
  end if;

  update public.pvp_rooms
  set status = 'completed', completed_at = coalesce(completed_at, now()), winner_user_id = v_winner
  where id = _room_id;

  perform public.settle_pvp_match_rewards(_room_id);
end;
$$;

revoke all on function public.complete_pvp_match_if_ready(uuid) from public, anon;

create or replace function public.settle_pvp_match_rewards(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room          public.pvp_rooms%rowtype;
  v_participant   record;
  v_participants  integer;
  v_month_key     date;
  v_xp_earned     integer;
  v_first_finisher uuid;
  v_opponent_id   uuid;
  v_credit        jsonb;
  v_credits       integer := 0;
  v_win_tier      smallint;
  v_ledger_key    text;
  v_player_credits integer;
begin
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;

  if v_room.rewards_settled_at is not null then
    return jsonb_build_object('already_settled', true, 'room_id', _room_id);
  end if;

  if v_room.status <> 'completed' then raise exception 'Room is not completed'; end if;
  if v_room.completed_at is null then raise exception 'Room completed_at is required'; end if;

  select count(*) into v_participants
  from public.pvp_participants where room_id = _room_id and submitted_at is not null;

  if v_participants <> v_room.max_players then
    raise exception 'Expected % submitted participants, got %', v_room.max_players, v_participants;
  end if;

  v_month_key := date_trunc('month', v_room.completed_at)::date;
  v_first_finisher := v_room.first_finisher_user_id;

  if v_first_finisher is not null then
    select pp.user_id into v_opponent_id
    from public.pvp_participants pp
    where pp.room_id = _room_id
      and pp.user_id <> v_first_finisher
      and pp.submitted_at is not null
    order by pp.submitted_at asc
    limit 1;

    v_credit := public.calculate_pvp_credit_award(
      v_first_finisher, v_opponent_id, v_month_key, _room_id
    );
    v_credits := coalesce((v_credit->>'amount')::integer, 0);
    v_win_tier := (v_credit->>'win_tier')::smallint;

    if v_credits > 0 then
      insert into public.credit_transactions (
        user_id, opponent_user_id, room_id, amount, win_tier, month_key
      ) values (
        v_first_finisher, v_opponent_id, _room_id, v_credits, v_win_tier, v_month_key
      ) on conflict (room_id, user_id) do nothing;

      v_ledger_key := 'earn:room:' || _room_id::text || ':' || v_first_finisher::text;
      perform public.append_credit_ledger_entry(
        v_first_finisher, v_credits, 'earn_pvp', v_ledger_key, 'pvp_room', _room_id,
        v_month_key,
        jsonb_build_object(
          'source', 'settle_pvp_match_rewards',
          'first_finisher', true,
          'room_code', v_room.room_code,
          'opponent_user_id', v_opponent_id,
          'win_tier', v_win_tier,
          'room_mode', v_room.room_mode::text,
          'is_draw', v_room.winner_user_id is null
        ),
        v_room.completed_at,
        public.get_user_plan_tier(v_first_finisher)
      );
    end if;
  end if;

  for v_participant in
    select * from public.pvp_participants
    where room_id = _room_id
    order by joined_at
  loop
    if v_participant.correct is null or v_participant.total is null then
      raise exception 'Participant % missing graded results', v_participant.user_id;
    end if;

    v_xp_earned := greatest(50, v_participant.correct::integer * 25);
    v_player_credits := case when v_participant.user_id = v_first_finisher then v_credits else 0 end;

    perform public.apply_user_progression_rewards(
      v_participant.user_id, v_participant.correct, v_participant.total,
      v_xp_earned, 0, v_month_key
    );

    update public.pvp_participants
    set xp_earned = v_xp_earned, credits_earned = v_player_credits
    where id = v_participant.id;

    if v_participant.attempt_id is not null then
      insert into public.quiz_attempts (
        attempt_id, user_id, quiz_id, mode, score,
        correct, total, best_streak, xp_earned, credits_earned, duration_ms
      ) values (
        v_participant.attempt_id, v_participant.user_id, v_room.quiz_id, 'pvp',
        v_participant.score, v_participant.correct, v_participant.total, v_participant.best_streak,
        v_xp_earned, v_player_credits, v_participant.duration_ms
      ) on conflict (attempt_id) do update set
        xp_earned = excluded.xp_earned,
        credits_earned = excluded.credits_earned;
    end if;
  end loop;

  update public.pvp_rooms set rewards_settled_at = now() where id = _room_id;
  return jsonb_build_object('already_settled', false, 'room_id', _room_id);
end;
$$;

create or replace function public.settle_multiplayer_match_rewards(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room            public.pvp_rooms%rowtype;
  v_participant     record;
  v_submitted       integer;
  v_month_key       date;
  v_xp_earned       integer;
  v_first_finisher  uuid;
  v_first_credit    integer;
  v_player_credits  integer;
  v_ledger_key      text;
begin
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    raise exception 'Not a multiplayer room';
  end if;
  if v_room.rewards_settled_at is not null then
    return jsonb_build_object('already_settled', true, 'room_id', _room_id);
  end if;
  if v_room.status <> 'completed' then raise exception 'Room is not completed'; end if;
  if v_room.rankings_finalized_at is null then
    raise exception 'Rankings must be finalized before reward settlement';
  end if;

  select count(*) into v_submitted
  from public.pvp_participants where room_id = _room_id and submitted_at is not null;

  if v_submitted <> v_room.active_player_count then
    raise exception 'Expected % submitted participants, got %',
      v_room.active_player_count, v_submitted;
  end if;

  v_month_key := date_trunc('month', v_room.completed_at)::date;
  v_first_finisher := v_room.first_finisher_user_id;
  v_first_credit := public.multiplayer_completion_credit_amount();

  if v_first_finisher is not null and v_first_credit > 0 then
    insert into public.credit_transactions (
      user_id, opponent_user_id, room_id, amount, win_tier, month_key
    ) values (
      v_first_finisher, null, _room_id, v_first_credit, 1, v_month_key
    ) on conflict (room_id, user_id) do nothing;

    v_ledger_key := 'earn:room:' || _room_id::text || ':' || v_first_finisher::text;
    perform public.append_credit_ledger_entry(
      v_first_finisher, v_first_credit, 'earn_multiplayer', v_ledger_key, 'pvp_room', _room_id,
      v_month_key,
      jsonb_build_object(
        'source', 'settle_multiplayer_match_rewards',
        'first_finisher', true,
        'room_code', v_room.room_code,
        'room_mode', v_room.room_mode::text
      ),
      v_room.completed_at,
      public.get_user_plan_tier(v_first_finisher)
    );
  end if;

  for v_participant in
    select * from public.pvp_participants
    where room_id = _room_id
    order by finish_rank asc nulls last, joined_at asc
  loop
    v_xp_earned := greatest(50, v_participant.correct::integer * 25);
    v_player_credits := case
      when v_participant.user_id = v_first_finisher then v_first_credit
      else 0
    end;

    perform public.apply_user_progression_rewards(
      v_participant.user_id, v_participant.correct, v_participant.total,
      v_xp_earned, 0, v_month_key
    );

    update public.pvp_participants
    set xp_earned = v_xp_earned, credits_earned = v_player_credits
    where id = v_participant.id;

    if v_participant.attempt_id is not null then
      update public.quiz_attempts
      set xp_earned = v_xp_earned, credits_earned = v_player_credits
      where attempt_id = v_participant.attempt_id;
    end if;
  end loop;

  update public.pvp_rooms set rewards_settled_at = now() where id = _room_id;
  return jsonb_build_object('already_settled', false, 'room_id', _room_id);
end;
$$;

revoke all on function public.settle_pvp_match_rewards(uuid) from public, anon, authenticated;
revoke all on function public.settle_multiplayer_match_rewards(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';