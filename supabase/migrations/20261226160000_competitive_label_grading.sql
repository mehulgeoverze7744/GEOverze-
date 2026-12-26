-- Hotfix: grade typed labels on single/image emoji questions + lifeline MC ids on competitive submits.
-- Safe on production that still runs the legacy 4-arg grade_quiz_submission.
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

grant execute on function public.grade_quiz_submission(text, jsonb, integer, boolean, uuid, uuid) to authenticated;

-- Competitive submit RPCs must pass attempt + user into grading for lifeline reconciliation.
create or replace function public.submit_multiplayer_attempt(
  _room_id uuid, _attempt_id uuid, _duration_ms integer, _answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_participant public.pvp_participants%rowtype;
  v_graded jsonb;
  v_correct smallint;
  v_total smallint;
  v_score integer;
  v_best_streak smallint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if _room_id is null then raise exception 'room_id is required'; end if;
  if _attempt_id is null then raise exception 'attempt_id is required and must not be null'; end if;
  if _duration_ms is null or _duration_ms <= 0 then raise exception 'duration_ms must be > 0'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then raise exception 'Not a multiplayer room'; end if;
  if v_room.status = 'completed' then raise exception 'Match is already completed'; end if;
  if v_room.status = 'cancelled' then raise exception 'Room is cancelled'; end if;
  if v_room.status <> 'playing' then raise exception 'Room is not in progress'; end if;
  select * into v_participant from public.pvp_participants
  where room_id = _room_id and user_id = v_uid for update;
  if not found then raise exception 'Participant not found'; end if;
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
  perform public.complete_multiplayer_match_if_ready(_room_id);
  return jsonb_build_object(
    'correct', v_correct, 'total', v_total, 'score', v_score,
    'best_streak', v_best_streak, 'duplicate', false,
    'room_state', public.build_multiplayer_room_state(_room_id)
  );
end;
$$;

revoke all on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) to authenticated;

notify pgrst, 'reload schema';